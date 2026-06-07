"""Moss + Supabase tools exposed to the LLM (livekit-agents 1.5+ API).

Retrieval (Moss):
  search_knowledge_base — persistent index; filtered by lead_id ∪ shared.
  search_conversation   — per-call session index.
  remember_about_lead   — explicit write of a durable fact to the KB.

Lead-gen (Supabase):
  create_lead       — materialize a CRM row mid-conversation.
  update_lead       — patch score/status/summary/etc as Ava learns.
  request_handoff   — qualify + queue a meeting request for a human AE.
  schedule_nurture  — keep the lead alive: set next_touch_at + log event.

Lifecycle (not LLM-callable):
  MossSession.record_turn          — mirrors transcript into session index.
  MossSession.persist_session_summary — end-of-call write-back to KB.
  MossSession.flush_to_supabase    — end-of-call dump of lead_messages.
"""
from __future__ import annotations

import asyncio
import os
import uuid
from typing import Optional

from livekit.agents import function_tool
from moss import DocumentInfo, MossClient, QueryOptions  # type: ignore[import-not-found]

import supabase_client as db
import zendesk_client as zd


SHARED_LEAD_ID = "shared"  # Moss metadata can't hold None — use sentinel.

# Module-level: Moss requires load_index() to be called in the QUERYING
# process before metadata filters work. We load each persistent KB once
# per process and cache that fact here.
_LOADED_INDEXES: set[str] = set()

# Minimum top-hit score below which we treat the retrieval as "not confident
# enough to ground a factual reply." Tunable via env. Hits below this get
# dropped before being shown to the LLM, and if nothing survives we return
# the INSUFFICIENT_CONFIDENCE sentinel that the system prompt handles.
MIN_SCORE = float(os.environ.get("RECALL_MIN_SCORE", "0.5"))
INSUFFICIENT_CONFIDENCE = (
    "INSUFFICIENT_CONFIDENCE: No knowledge-base hit cleared the relevance "
    "threshold for this query. You MUST NOT answer the user's question from "
    "general knowledge. Respond only with the deferral phrase from your "
    "system prompt and call schedule_nurture or request_handoff."
)


def _moss() -> MossClient:
    return MossClient(
        os.environ["MOSS_PROJECT_ID"],
        os.environ["MOSS_PROJECT_KEY"],
    )


def _lead_filter(lead_id: Optional[str]) -> dict:
    """Filter: this lead's docs ∪ shared docs."""
    if lead_id:
        return {
            "$or": [
                {"field": "lead_id", "condition": {"$eq": lead_id}},
                {"field": "lead_id", "condition": {"$eq": SHARED_LEAD_ID}},
            ]
        }
    return {"field": "lead_id", "condition": {"$eq": SHARED_LEAD_ID}}


class MossSession:
    """Per-call state: Moss session index + mutable lead_id + transcript buffer."""

    def __init__(self, *, knowledge_base_id: str, session_label: str, lead_id: Optional[str]):
        self.client = _moss()
        self.knowledge_base_id = knowledge_base_id  # Moss index NAME (not UUID)
        self.lead_id = lead_id
        self._session_label = session_label
        self.session_index = None  # populated by setup() (async)
        self.transcript: list[tuple[str, str]] = []

    async def setup(self) -> None:
        """Resolve the per-call SessionIndex and ensure the persistent KB is
        loaded into this agent process (required for metadata filters)."""
        self.session_index = await self.client.session(self._session_label)
        if self.knowledge_base_id and self.knowledge_base_id not in _LOADED_INDEXES:
            try:
                await self.client.load_index(self.knowledge_base_id)
                _LOADED_INDEXES.add(self.knowledge_base_id)
                print(f"[moss] loaded index '{self.knowledge_base_id}'", flush=True)
            except Exception as e:  # noqa: BLE001
                print(f"[moss] load_index failed: {e}", flush=True)

    def record_turn(self, speaker: str, text: str) -> None:
        if not text.strip():
            return
        self.transcript.append((speaker, text))
        if self.session_index is not None:
            asyncio.create_task(self._insert_session(speaker, text))

    async def _insert_session(self, speaker: str, text: str) -> None:
        try:
            doc = DocumentInfo(
                id=f"turn-{len(self.transcript)}-{uuid.uuid4().hex[:6]}",
                text=f"{speaker}: {text}",
                metadata={"speaker": speaker},
            )
            await self.session_index.add_docs([doc])
        except Exception as e:  # noqa: BLE001
            print(f"[moss] session insert failed: {e}", flush=True)

    async def persist_session_summary(self, summary: str) -> None:
        if not self.knowledge_base_id or not self.lead_id:
            return
        try:
            doc = DocumentInfo(
                id=f"call-{uuid.uuid4().hex}",
                text=summary,
                metadata={"lead_id": self.lead_id, "kind": "call_summary"},
            )
            await self.client.add_docs(self.knowledge_base_id, [doc])
            db.update_lead_fields(self.lead_id, {"summary": summary})
        except Exception as e:  # noqa: BLE001
            print(f"[moss] persistent insert failed: {e}", flush=True)

    def flush_to_supabase(self) -> None:
        if not self.lead_id or not self.transcript:
            return
        try:
            db.insert_messages(self.lead_id, self.transcript)
        except Exception as e:  # noqa: BLE001
            print(f"[supabase] messages flush failed: {e}", flush=True)


def build_moss_tools(*, session: MossSession, request_end_call=None,
                     include_zendesk: bool = False):
    """Return a list of @function_tool callables bound to this MossSession.

    `request_end_call(reason: str) -> None` is an optional callback main.py
    provides so the LLM can hang up the LiveKit room when the user is done.

    `include_zendesk=True` adds Sam's Zendesk action tools (lookup, get,
    internal note, escalate). Only enable for the Sam persona.
    """

    # ------------------------------------------------------------------ retrieval

    @function_tool
    async def search_knowledge_base(query: str) -> str:
        """Semantic search over Recall's persistent knowledge base. Always call
        this before stating any factual claim about Northstar or this customer.
        Results are auto-filtered to the current lead's history plus shared docs."""
        if not session.knowledge_base_id:
            return "Knowledge base not configured for this persona."
        try:
            results = await session.client.query(
                session.knowledge_base_id,
                query,
                QueryOptions(top_k=4, filter=_lead_filter(session.lead_id)),
            )
            docs = getattr(results, "docs", [])
            # Drop weak hits — only feed the LLM things it can ground a reply in.
            strong = [d for d in docs if (getattr(d, "score", 0.0) or 0.0) >= MIN_SCORE]
            top_score = max((getattr(d, "score", 0.0) or 0.0) for d in docs) if docs else 0.0
            print(f"[moss] search_knowledge_base('{query}') → {len(docs)} hits, "
                  f"{len(strong)} ≥ {MIN_SCORE} (top={top_score:.2f})", flush=True)
            for i, h in enumerate(strong[:2], 1):
                snippet = (getattr(h, "text", "") or "")[:120].replace("\n", " ")
                score = getattr(h, "score", None)
                print(f"  hit {i} ({score:.2f}): {snippet}…", flush=True)
            if not strong:
                return INSUFFICIENT_CONFIDENCE
            return _format_hits(strong)
        except Exception as e:  # noqa: BLE001
            print(f"[moss] search_knowledge_base error: {e}", flush=True)
            return f"Search failed: {e}"

    @function_tool
    async def search_conversation(query: str) -> str:
        """Search what has already been said in this call. Use when the user
        refers to something earlier ('like I mentioned', 'the number I gave you')."""
        try:
            results = await session.session_index.query(query, QueryOptions(top_k=4))
            return _format_hits(getattr(results, "docs", []))
        except Exception as e:  # noqa: BLE001
            return f"Search failed: {e}"

    @function_tool
    async def remember_about_lead(fact: str) -> str:
        """Save a durable fact about this lead to Recall's persistent memory so
        the next call benefits. Use SPARINGLY — only timelines, named decision-makers,
        budget signals, explicit commitments. Skip pleasantries. `fact` should be
        one self-contained sentence."""
        if not session.knowledge_base_id:
            return "Knowledge base not configured."
        if not session.lead_id:
            return "No lead context — call create_lead first."
        try:
            doc = DocumentInfo(
                id=f"fact-{uuid.uuid4().hex}",
                text=fact,
                metadata={"lead_id": session.lead_id, "kind": "agent_fact"},
            )
            await session.client.add_docs(session.knowledge_base_id, [doc])
            return "Saved."
        except Exception as e:  # noqa: BLE001
            return f"Save failed: {e}"

    # ------------------------------------------------------------------ lead-gen

    @function_tool
    async def lookup_lead(query: str) -> str:
        """Check Supabase for an existing lead by company name, email, or
        person name BEFORE calling create_lead. Returns the top 3 matches with
        their lead_id, status, last summary, and last touch date. If a clearly
        matching lead is found, set session by calling this tool's returned
        lead_id with update_lead — and acknowledge to the user that they're
        already in the system. Only call create_lead when this returns no
        match for a clearly new prospect."""
        try:
            hits = db.search_leads(query)
            if not hits:
                return "No matching lead found in the system."
            lines = []
            for h in hits:
                summary = (h.get("summary") or "(no prior summary)")[:200]
                lines.append(
                    f"[{h['id']}] {h.get('name') or '?'} at {h.get('company') or '?'} "
                    f"({h.get('email') or 'no email'}) — status={h.get('status')}, "
                    f"score={h.get('score')}, last_touch={h.get('last_touch_at')}\n  "
                    f"summary: {summary}"
                )
            return "\n".join(lines)
        except Exception as e:  # noqa: BLE001
            return f"Lookup failed: {e}"

    @function_tool
    async def attach_existing_lead(lead_id: str) -> str:
        """Scope this call to an existing lead returned by lookup_lead. Sets
        session.lead_id so all subsequent Moss reads/writes for the rest of
        this call use that lead's history. Use this immediately after
        lookup_lead returns a match the user has confirmed."""
        try:
            existing = db.get_lead(lead_id)
            if not existing:
                return f"No lead with id {lead_id}."
            session.lead_id = lead_id
            return (
                f"Attached. This call is now scoped to {existing.get('name') or '?'} "
                f"at {existing.get('company') or '?'} (status={existing.get('status')})."
            )
        except Exception as e:  # noqa: BLE001
            return f"Attach failed: {e}"

    @function_tool
    async def create_lead(
        name: str = "",
        company: str = "",
        title: str = "",
        email: str = "",
    ) -> str:
        """Materialize a CRM lead. This function is automatically dedup-safe:
        if a row with the same email OR same name+company already exists, it
        will return that existing lead's id INSTEAD of creating a duplicate.
        Call this as soon as you have name + company OR email. Pass '' for
        unknown fields — they'll be backfilled later."""
        if session.lead_id:
            return f"Lead already attached: {session.lead_id}"
        try:
            lead_id, existing = db.insert_lead(
                name=name or None, company=company or None,
                title=title or None, email=email or None, source="voice",
            )
            session.lead_id = lead_id
            if existing:
                summary = (existing.get("summary") or "(no prior summary)")[:240]
                return (
                    f"DEDUP MATCH — this is a returning contact: lead {lead_id}, "
                    f"status={existing.get('status')}, score={existing.get('score')}, "
                    f"last_touch={existing.get('last_touch_at')}.\n"
                    f"Prior summary: {summary}\n"
                    f"→ Acknowledge to the user that they're already in your "
                    f"system and reference what was discussed previously. "
                    f"Do NOT pretend this is a first conversation."
                )
            return f"Created new lead {lead_id}."
        except db.LeadIdentityError:
            return ("Cannot create a lead with no name, company, or email. "
                    "Ask the user for at least one of those first, then retry.")
        except Exception as e:  # noqa: BLE001
            return f"Create failed: {e}"

    @function_tool
    async def update_lead(
        score: int = -1,
        status: str = "",
        name: str = "",
        company: str = "",
        title: str = "",
        email: str = "",
    ) -> str:
        """Patch fields on the current lead row. `score` is 0-100 qualification
        score (or -1 to skip). `status` is one of new|qualified|nurture|disqualified
        (or '' to skip). Pass '' for any contact field you don't want to change."""
        if not session.lead_id:
            return "No lead in context — call create_lead first."
        fields: dict = {}
        if score >= 0: fields["score"] = score
        if status:    fields["status"] = status
        if name:      fields["name"] = name
        if company:   fields["company"] = company
        if title:     fields["title"] = title
        if email:     fields["email"] = email
        if not fields:
            return "Nothing to update."
        try:
            db.update_lead_fields(session.lead_id, fields)
            return f"Updated: {', '.join(fields)}"
        except Exception as e:  # noqa: BLE001
            return f"Update failed: {e}"

    @function_tool
    async def request_handoff(reason: str, suggested_times: str = "") -> str:
        """Queue a meeting with a human AE. Use when the lead is qualified AND
        wants to talk to a person. `reason` should explain WHY in one sentence.
        `suggested_times` is comma-separated ISO timestamps the lead proposed
        (or ''). Sets the lead's status to 'qualified'."""
        if not session.lead_id:
            return "No lead in context — call create_lead first."
        try:
            times = [t.strip() for t in suggested_times.split(",") if t.strip()] or None
            db.update_lead_fields(session.lead_id, {"status": "qualified"})
            mr_id = db.insert_meeting_request(
                lead_id=session.lead_id, reason=reason, suggested_times=times
            )
            db.insert_event(lead_id=session.lead_id, kind="handed_off", payload={"meeting_request_id": mr_id})
            return f"Handoff queued (meeting_request {mr_id})."
        except Exception as e:  # noqa: BLE001
            return f"Handoff failed: {e}"

    @function_tool
    async def schedule_nurture(days: int, reason: str) -> str:
        """Schedule a future re-engagement when the lead is interested but not
        ready now (waiting on budget, evaluating, etc.). Sets status='nurture'
        and bumps next_touch_at. `days` = how many days from now to re-engage."""
        if not session.lead_id:
            return "No lead in context — call create_lead first."
        try:
            db.update_lead_fields(
                session.lead_id,
                {"status": "nurture", "next_touch_at": f"now() + interval '{int(days)} days'"},
            )
            db.insert_event(lead_id=session.lead_id, kind="nurture_scheduled", payload={"days": days, "reason": reason})
            return f"Scheduled re-engagement in {days} day(s)."
        except Exception as e:  # noqa: BLE001
            return f"Schedule failed: {e}"

    @function_tool
    async def end_call(closing_message: str) -> str:
        """Hang up the LiveKit room. Use ONLY when the user explicitly asks to
        end the call ('end the call', 'hang up', 'we're done', 'goodbye',
        'bye'). NEVER end the call on your own initiative — wait for the user
        to ask. `closing_message` is what you'll say right before disconnecting
        (e.g. 'Thanks Marcus, talk soon.'). The user will hear this fully
        before the call drops."""
        if request_end_call is None:
            return "End-call not supported in this context."
        request_end_call(closing_message)
        return "Closing the call after the spoken message finishes."

    # ---------------------------------------------------------------- Zendesk
    # Only registered for Sam (the support persona). Ava/Jordan never see these.

    @function_tool
    async def lookup_ticket(query: str) -> str:
        """Search Zendesk for tickets. Query examples:
          'priya@brightlane.com'                  (find by requester email)
          'subject:Pickbot 7 idle'                (find by subject text)
          'status<solved priority:high'            (status filter)
          '4821'                                  (find by ticket id)
        Returns up to 5 most-recently-updated matches with id, subject,
        status, priority, requester."""
        try:
            hits = zd.search_tickets(query, limit=5)
            if not hits:
                return "No matching tickets."
            lines = []
            for t in hits:
                lines.append(
                    f"[#{t.get('id')}] {t.get('subject') or '(no subject)'} — "
                    f"status={t.get('status')}, priority={t.get('priority')}, "
                    f"updated={t.get('updated_at')}"
                )
            return "\n".join(lines)
        except Exception as e:  # noqa: BLE001
            return f"Zendesk search failed: {e}"

    @function_tool
    async def get_ticket_details(ticket_id: int) -> str:
        """Pull full ticket info AND the recent comment thread for a specific
        ticket id. Use this once you've narrowed down a ticket via lookup_ticket
        so you have the conversation context before suggesting a fix."""
        try:
            data = zd.get_ticket_details(ticket_id)
            t = data["ticket"]
            cs = data["comments"][-6:]  # last 6 comments — enough context
            header = (
                f"#{t.get('id')}: {t.get('subject')}\n"
                f"status={t.get('status')}, priority={t.get('priority')}, "
                f"requester_id={t.get('requester_id')}, assignee_id={t.get('assignee_id')}\n"
            )
            comments = "\n".join(
                f"  {c.get('created_at')} {'(internal)' if not c.get('public') else ''}: "
                f"{(c.get('body') or '')[:300]}"
                for c in cs
            )
            return f"{header}\nRecent comments:\n{comments}"
        except Exception as e:  # noqa: BLE001
            return f"Zendesk fetch failed: {e}"

    @function_tool
    async def add_internal_note(ticket_id: int, note: str) -> str:
        """Drop a PRIVATE comment on a ticket — visible to the team, never to
        the customer. Use after diagnostics ('Confirmed firmware 4.2.1, "
        recommended rollback') so the next human walks in with context."""
        try:
            zd.add_internal_note(ticket_id, note)
            return f"Internal note added to ticket #{ticket_id}."
        except Exception as e:  # noqa: BLE001
            return f"Note failed: {e}"

    @function_tool
    async def escalate_to_specialist(
        ticket_id: int,
        team_or_email: str,
        reason: str,
        priority: str = "",
    ) -> str:
        """Re-route the ticket to a different team or specific agent. Pass
        `team_or_email` as either an email (assigns that user) or a group
        name (queues to that team). `reason` is appended as an internal note
        so the receiving human has context. Optional `priority`: 'low' |
        'normal' | 'high' | 'urgent'."""
        try:
            # Decide: email → assignee, otherwise → group name lookup
            assignee_id = None
            group_id = None
            if "@" in team_or_email:
                users = zd.list_users(role="agent")
                match = next((u for u in users if u.get("email", "").lower()
                              == team_or_email.lower()), None)
                if not match:
                    return f"No agent found with email {team_or_email}."
                assignee_id = match["id"]
            else:
                groups = zd.list_groups()
                match = next((g for g in groups if g.get("name", "").lower()
                              == team_or_email.lower()), None)
                if not match:
                    available = ", ".join(g.get("name", "?") for g in groups)
                    return f"No group named {team_or_email!r}. Available: {available}"
                group_id = match["id"]
            zd.escalate_ticket(
                ticket_id,
                group_id=group_id,
                assignee_id=assignee_id,
                reason=reason,
                priority=priority or None,
            )
            return f"Ticket #{ticket_id} escalated to {team_or_email} (reason logged)."
        except Exception as e:  # noqa: BLE001
            return f"Escalation failed: {e}"

    base_tools = [
        search_knowledge_base, search_conversation, remember_about_lead,
        lookup_lead, attach_existing_lead,
        create_lead, update_lead, request_handoff, schedule_nurture, end_call,
    ]
    if include_zendesk:
        base_tools += [lookup_ticket, get_ticket_details, add_internal_note,
                       escalate_to_specialist]
    return base_tools


def _format_hits(docs) -> str:
    if not docs:
        return "No relevant results."
    lines = []
    for i, h in enumerate(docs, 1):
        text = getattr(h, "text", None) or getattr(h, "content", "")
        score = getattr(h, "score", None)
        score_s = f" ({score:.2f})" if isinstance(score, float) else ""
        lines.append(f"[{i}]{score_s} {text}")
    return "\n".join(lines)
