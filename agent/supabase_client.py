"""Thin wrapper around the Supabase Python client for Recall's lead-gen tables.

The agent uses the SERVICE_ROLE key (RLS bypass) — never expose to the browser.

Lead identity / dedup is two-layered:
  - Supabase is the durable record (id, status, score, summary, timestamps).
  - Moss `recall-leads` index is the SEMANTIC LOOKUP layer — embeddings of
    name + company + email handle STT drift ('b@usgoblin' ≈ 'obi@usegoblin')
    and abbreviation collapse ('Goblin Labs' ≈ 'Goblin Labs Incorporated')
    natively, no Levenshtein hack needed.

  Write path:  insert_lead → Supabase row first → mirror to Moss.
  Read path:   find_existing_lead → Moss top-1 above threshold → fetch from
               Supabase by id. Falls back to Supabase ilike if Moss is cold.
"""
from __future__ import annotations

import asyncio
import os
from typing import Any, Optional

from supabase import Client, create_client  # type: ignore[import-not-found]
from moss import DocumentInfo, MossClient, QueryOptions  # type: ignore[import-not-found]


_singleton: Optional[Client] = None
_moss_singleton: Optional[MossClient] = None

LEADS_INDEX = "recall-leads"
LEADS_INDEX_LOADED = False
LEADS_MIN_SCORE = float(os.environ.get("RECALL_LEADS_MIN_SCORE", "0.55"))


def db() -> Client:
    global _singleton
    if _singleton is None:
        _singleton = create_client(
            os.environ["SUPABASE_URL"],
            os.environ["SUPABASE_SERVICE_ROLE_KEY"],
        )
    return _singleton


def _moss() -> MossClient:
    global _moss_singleton
    if _moss_singleton is None:
        _moss_singleton = MossClient(
            os.environ["MOSS_PROJECT_ID"],
            os.environ["MOSS_PROJECT_KEY"],
        )
    return _moss_singleton


# ----------------------------------------------------------------------------
# Identity errors
# ----------------------------------------------------------------------------
class LeadIdentityError(ValueError):
    """Raised when insert_lead has no identifying fields."""


# ----------------------------------------------------------------------------
# Moss index management
# ----------------------------------------------------------------------------
def _lead_doc_text(name: Optional[str], company: Optional[str],
                   email: Optional[str], title: Optional[str] = None) -> str:
    """Composite text Moss embeds. Order matters less than the LLM does for
    text; embeddings care about all three semantic signals together."""
    parts = []
    if name:    parts.append(f"Name: {name}")
    if title:   parts.append(f"Title: {title}")
    if company: parts.append(f"Company: {company}")
    if email:   parts.append(f"Email: {email}")
    return " | ".join(parts) if parts else "(unknown lead)"


async def _ensure_leads_index_loaded() -> None:
    """Moss needs load_index() in the QUERYING process before filters work."""
    global LEADS_INDEX_LOADED
    if LEADS_INDEX_LOADED:
        return
    try:
        await _moss().load_index(LEADS_INDEX)
        LEADS_INDEX_LOADED = True
        print(f"[moss] loaded leads index '{LEADS_INDEX}'", flush=True)
    except Exception as e:  # noqa: BLE001 — index may not exist yet on first run
        print(f"[moss] load_index('{LEADS_INDEX}') failed: {e}", flush=True)


async def _index_lead_in_moss(*, lead_id: str, name: Optional[str],
                              company: Optional[str], email: Optional[str],
                              title: Optional[str] = None,
                              status: Optional[str] = None) -> None:
    text = _lead_doc_text(name, company, email, title)
    meta: dict[str, str] = {"lead_id": lead_id}
    if status:
        meta["status"] = status
    try:
        doc = DocumentInfo(id=lead_id, text=text, metadata=meta)
        await _moss().add_docs(LEADS_INDEX, [doc])
    except Exception as e:  # noqa: BLE001
        print(f"[moss] lead index write failed for {lead_id}: {e}", flush=True)


def _mirror_to_moss_sync(*, lead_id: str, name=None, company=None,
                         email=None, title=None, status=None) -> None:
    """Fire-and-forget Moss mirror from a sync caller. Picks up the running
    loop if one exists; otherwise creates a one-shot loop."""
    coro = _index_lead_in_moss(lead_id=lead_id, name=name, company=company,
                               email=email, title=title, status=status)
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(coro)
            return
    except RuntimeError:
        pass
    try:
        asyncio.run(coro)
    except Exception as e:  # noqa: BLE001
        print(f"[moss] sync mirror failed: {e}", flush=True)


# ----------------------------------------------------------------------------
# leads
# ----------------------------------------------------------------------------
def get_lead(lead_id: str) -> Optional[dict]:
    res = db().table("leads").select("*").eq("id", lead_id).limit(1).execute()
    return res.data[0] if res.data else None


def search_leads(query: str, limit: int = 3) -> list[dict]:
    """Fallback Supabase substring search (used only if Moss returns nothing)."""
    q = query.strip().lower()
    if not q:
        return []
    res = (
        db()
        .table("leads")
        .select("id, name, company, title, email, status, score, summary, last_touch_at")
        .or_(f"company.ilike.%{q}%,email.ilike.%{q}%,name.ilike.%{q}%")
        .order("last_touch_at", desc=True)
        .limit(limit)
        .execute()
    )
    return res.data or []


async def find_existing_lead_async(
    *,
    name: Optional[str] = None,
    company: Optional[str] = None,
    email: Optional[str] = None,
) -> Optional[dict]:
    """Moss-first semantic lookup → Supabase fetch by id. Handles email
    typos, company-suffix drift, name-only matches, all natively via
    embeddings. Falls back to Supabase ilike if Moss is cold."""
    await _ensure_leads_index_loaded()
    query_text = _lead_doc_text(name, company, email)
    if query_text != "(unknown lead)":
        try:
            results = await _moss().query(
                LEADS_INDEX, query_text, QueryOptions(top_k=3),
            )
            docs = getattr(results, "docs", [])
            if docs:
                top = docs[0]
                score = getattr(top, "score", 0.0) or 0.0
                if score >= LEADS_MIN_SCORE:
                    lead_id = (getattr(top, "metadata", {}) or {}).get("lead_id")
                    if lead_id:
                        row = get_lead(lead_id)
                        if row:
                            print(f"[moss] lead lookup hit: {lead_id} "
                                  f"(score={score:.2f}) for {query_text!r}", flush=True)
                            return row
        except Exception as e:  # noqa: BLE001
            print(f"[moss] lead lookup failed, falling back to Supabase: {e}", flush=True)
    # Fallback: Supabase substring search on whichever fields we have.
    for q in (email, company, name):
        if not q:
            continue
        hits = search_leads(q, limit=1)
        if hits:
            return hits[0]
    return None


def find_existing_lead(
    *,
    name: Optional[str] = None,
    company: Optional[str] = None,
    email: Optional[str] = None,
) -> Optional[dict]:
    """Sync wrapper around the async Moss-backed lookup."""
    coro = find_existing_lead_async(name=name, company=company, email=email)
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            # We're inside an async context but the caller is sync. Run in a
            # nested loop via a thread-bound future. The agent's tool calls
            # are async though, so this branch should rarely trigger.
            fut = asyncio.run_coroutine_threadsafe(coro, loop)
            return fut.result(timeout=5)
    except RuntimeError:
        pass
    return asyncio.run(coro)


def insert_lead(
    *,
    name: Optional[str] = None,
    company: Optional[str] = None,
    title: Optional[str] = None,
    email: Optional[str] = None,
    source: str = "voice",
) -> tuple[str, Optional[dict]]:
    """Create a lead row OR return the existing one. Returns (id, existing).
    Mirrors the (new or matched) lead into Moss for future semantic lookup.

    Raises LeadIdentityError if no identifying field is provided."""
    if not (name or company or email):
        raise LeadIdentityError(
            "insert_lead requires at least one of name, company, or email"
        )

    existing = find_existing_lead(name=name, company=company, email=email)
    if existing:
        # Backfill fields we now have but the existing row doesn't.
        patch = {}
        if name and not existing.get("name"):       patch["name"] = name
        if company and not existing.get("company"): patch["company"] = company
        if title and not existing.get("title"):     patch["title"] = title
        if email and not existing.get("email"):     patch["email"] = email
        if patch:
            update_lead_fields(existing["id"], patch)
            # Re-mirror with backfilled fields so Moss embedding stays fresh.
            _mirror_to_moss_sync(
                lead_id=existing["id"],
                name=patch.get("name") or existing.get("name"),
                company=patch.get("company") or existing.get("company"),
                email=patch.get("email") or existing.get("email"),
                title=patch.get("title") or existing.get("title"),
                status=existing.get("status"),
            )
        print(f"[supabase] dedup hit: existing lead {existing['id']} for "
              f"{name!r}/{company!r}/{email!r}", flush=True)
        return existing["id"], existing

    res = (
        db().table("leads")
        .insert({"name": name, "company": company, "title": title,
                 "email": email, "source": source})
        .execute()
    )
    lead_id = res.data[0]["id"]
    insert_event(lead_id=lead_id, kind="created", payload={"source": source})
    _mirror_to_moss_sync(lead_id=lead_id, name=name, company=company,
                         email=email, title=title, status="new")
    return lead_id, None


def update_lead_fields(lead_id: str, fields: dict[str, Any]) -> None:
    """Patch any subset of {score, status, summary, next_touch_at, ...}."""
    fields = {**fields, "last_touch_at": "now()"}
    db().table("leads").update(fields).eq("id", lead_id).execute()
    if "status" in fields:
        insert_event(lead_id=lead_id, kind=f"status_{fields['status']}", payload=fields)
    # Re-mirror identifying fields if any of them changed.
    if any(k in fields for k in ("name", "company", "email", "title", "status")):
        row = get_lead(lead_id)
        if row:
            _mirror_to_moss_sync(
                lead_id=lead_id,
                name=row.get("name"),
                company=row.get("company"),
                email=row.get("email"),
                title=row.get("title"),
                status=row.get("status"),
            )


# ----------------------------------------------------------------------------
# lead_messages — bulk insert at end of call to avoid hot-path latency
# ----------------------------------------------------------------------------
def insert_messages(lead_id: str, turns: list[tuple[str, str]]) -> None:
    if not turns:
        return
    rows = [{"lead_id": lead_id, "speaker": s, "text": t} for s, t in turns]
    db().table("lead_messages").insert(rows).execute()


# ----------------------------------------------------------------------------
# lead_events — structured timeline
# ----------------------------------------------------------------------------
def insert_event(*, lead_id: str, kind: str, payload: Optional[dict] = None) -> None:
    db().table("lead_events").insert(
        {"lead_id": lead_id, "kind": kind, "payload": payload}
    ).execute()


# ----------------------------------------------------------------------------
# meeting_requests — handoff queue
# ----------------------------------------------------------------------------
def insert_meeting_request(
    *,
    lead_id: str,
    reason: str,
    suggested_times: Optional[list[str]] = None,
    notes: Optional[str] = None,
) -> int:
    res = (
        db()
        .table("meeting_requests")
        .insert(
            {
                "lead_id": lead_id,
                "reason": reason,
                "suggested_times": suggested_times,
                "notes": notes,
            }
        )
        .execute()
    )
    return res.data[0]["id"]
