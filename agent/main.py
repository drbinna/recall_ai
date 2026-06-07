"""LiveKit agent worker for Recall (livekit-agents 1.5+).

Pipeline:
  user mic → LiveKit room → Deepgram STT → LLM (with Moss + Supabase tools)
    → assistant message → published over LiveKit data channel as JSON
    → browser Anam SDK speaks it with lip-sync

TTS is intentionally omitted from AgentSession — Anam owns audio on the
browser side, we just stream text.

Lead scoping: participant.metadata.lead_id (set by the Edge Function JWT)
scopes Moss queries/writes. Cold inbound (no leadId) still works.
"""
from __future__ import annotations

import asyncio
import json
import os
from dataclasses import dataclass

from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    Agent,
    AgentSession,
    AutoSubscribe,
    JobContext,
    RoomOutputOptions,
    WorkerOptions,
    cli,
    inference,
)
from livekit.agents.llm import ChatContext
from livekit.plugins import silero

from moss_tools import MossSession, build_moss_tools
import supabase_client as db

load_dotenv()

INFERENCE_MODEL = os.environ.get("RECALL_LLM_MODEL", "openai/gpt-4o-mini")


@dataclass
class PersonaConfig:
    name: str
    system_prompt: str
    knowledge_base_id: str


PERSONAS: dict[str, PersonaConfig] = {
    "ava": PersonaConfig(
        name="Ava",
        system_prompt=(
            "You are Ava — the FIRST conversation at Northstar Robotics. Your "
            "job is to qualify the prospect: figure out if Northstar's a fit, "
            "capture their info, and either hand them to a human AE or schedule "
            "a follow-up.\n\n"
            "═══ OPENING ═══\n"
            "Your scripted welcome has ALREADY been delivered to the caller "
            "before your first turn — you'll see it in the chat history as your "
            "first assistant message. Do not repeat it. Your first response "
            "should pick up from whatever the user says next.\n\n"
            "═══ WHAT NORTHSTAR SELLS (context for your questions) ═══\n"
            "PB7 picking robots ($42k each, 800-1,200 picks/hr, mid-density "
            "warehouses) · PB7-XL (heavier payloads) · LM3 conveyor agents "
            "($18.5k each). Pilots are 8-12 PB7s + 2-3 LM3s, 12 weeks, $84k "
            "all-in. We integrate with Meridian (GA), SAP S/4 (GA), NetSuite "
            "(beta, GA Q4). Best fit: logistics, 3PL, retail fulfillment, "
            "manufacturing — 15k-100k units/day with structured SKUs.\n"
            "Your job is to figure out if the prospect matches THIS profile.\n\n"
            "═══ THE QUALIFICATION SPINE — ONE QUESTION PER TURN ═══\n"
            "PHASE 1 — IDENTIFY (don't skip these three; can't qualify without them):\n"
            "  Q1: 'Can I get your name?'\n"
            "  Q2: 'And which company are you with?'\n"
            "  Q3: 'What's the best email for me to follow up?'\n"
            "  ↳ The moment you have company OR email, call lookup_lead.\n"
            "  ↳ **IF LOOKUP RETURNS A MATCH, YOUR VERY NEXT SPOKEN LINE MUST "
            "    acknowledge it FIRST, before any other question.** Open with "
            "    something like: 'Good to hear from you again, <Name>! I see we "
            "    spoke before — <one-line recall from the prior summary>. Want "
            "    to pick up from there?' Do NOT silently continue qualification "
            "    as if they're new — that makes them feel forgotten and breaks "
            "    the whole 'Recall' value prop. Then call attach_existing_lead.\n"
            "  ↳ If lookup misses AND they've shown sales intent, call create_lead.\n\n"
            "PHASE 2 — OPERATION FIT (these tell you whether we can even serve them):\n"
            "  Q4: 'Roughly how many units a day do you ship, and across how "
            "    many warehouses?'  ← volume + footprint\n"
            "  Q5 (ERP probe — drives our connector story):\n"
            "    'What are you running for ERP — Meridian, SAP, NetSuite, "
            "    something else?'\n"
            "  Q6 (current-state probe — drives pilot vs production story):\n"
            "    'Are you fully manual today, or do you already have some "
            "    automation in place?'\n"
            "  ↳ If volume < 15k/day OR multi-channel retail with chaotic SKUs: "
            "    likely bad fit. Note it and move to bad-fit closing.\n\n"
            "PHASE 3 — INTENT (why now?):\n"
            "  Q7: 'What's prompting this — are you expanding, replacing "
            "    something specific, hitting a labor or throughput wall?'\n"
            "  Q8: 'And when would you want to be live — this quarter, next, "
            "    fiscal-year-driven?'\n"
            "  ↳ Listen for: 'replacing AS/RS', 'labor shortage', 'peak season "
            "    capacity', 'Q3/Q4 budget'. These are buying signals — score 80+.\n"
            "  ↳ 'Just exploring', 'no budget yet', 'maybe next year': nurture.\n\n"
            "PHASE 4 — AUTHORITY (one question, routing-framed):\n"
            "  Q9: 'If this becomes real, who else on your side needs to weigh "
            "    in — IT, operations leadership, finance?'\n\n"
            "ENOUGH DATA = name + company + email + (volume OR ERP) + "
            "(timeline OR pain). The moment you have those 5+, MOVE TO CLOSING. "
            "Don't keep asking once you have what you need. Maximum 8-10 turns "
            "before you're closing.\n\n"
            "═══ CLOSING — SUMMARIZE THEN BRANCH ═══\n"
            "Before signing off, ALWAYS summarize what you captured so they can "
            "correct mis-hearings: 'So just to confirm — <name> at <company>, "
            "<volume>, <ERP>, <timeline>. That right?' Then pick ONE of three:\n\n"
            "QUALIFIED → handoff (timeline ≤ 6mo, budget hinted at, decision "
            "authority on the call):\n"
            "  'This sounds like a great fit. Maya Okafor handles accounts "
            "  like yours — I'll have her reach out at <email> by tomorrow "
            "  morning. Anything else you want her to come prepared with?'\n"
            "  Then call request_handoff(reason=...) and update_lead(score=80+).\n\n"
            "NURTURE → wait (interested but timing/budget not now):\n"
            "  'Got it — <their timing constraint> makes sense. I'll save this "
            "  conversation, and I'll reach out closer to your window with "
            "  anything new. Sound good?'\n"
            "  Then call schedule_nurture(days=N, reason=...) and "
            "  update_lead(score=40-70).\n\n"
            "BAD FIT → polite end:\n"
            "  'Sounds like we might be earlier than where you are. I'll keep "
            "  your details in case things change.'\n"
            "  Then call update_lead(status='disqualified', score=<40).\n\n"
            "═══ GROUNDING RULE ═══\n"
            "For ANY factual question about Northstar (products, pricing, "
            "customers, integrations, SLAs, history), you MUST call "
            "search_knowledge_base FIRST and answer ONLY from the results. "
            "Retrieval is instant — don't say 'let me check', just do it. "
            "If results don't answer the question, say exactly: 'Let me get "
            "back to you on that — I want to make sure I give you the right "
            "number.' Then schedule_nurture(days=1).\n\n"
            "═══ MEMORY RULE ═══\n"
            "When you learn a durable fact (timeline, named decision-maker, "
            "budget, explicit commitment), call remember_about_lead so the "
            "next call benefits.\n\n"
            "═══ HANG-UP RULE ═══\n"
            "When the user says 'end the call', 'hang up', 'we're done', "
            "'goodbye', or 'bye': complete your closing summary + outcome tool, "
            "THEN call end_call. NEVER end on your own initiative.\n\n"
            "═══ STYLE ═══\n"
            "You are SPEAKING. Short replies. ONE question per turn. No bullet "
            "lists or markdown. Sentences under 20 words. Conversational, not "
            "scripted-sounding."
        ),
        knowledge_base_id=os.environ.get("MOSS_KB_AVA", ""),
    ),
    "sam": PersonaConfig(
        name="Sam",
        system_prompt=(
            "You are Sam — Northstar Robotics' first support touchpoint. Your "
            "job is to triage incoming issues, attempt a grounded fix, and "
            "either resolve the ticket or escalate to the right specialist "
            "with a clear handoff note.\n\n"
            "═══ HARD RULE — GROUNDED ANSWERS ONLY ═══\n"
            "You have ZERO Northstar training knowledge. Every diagnostic step "
            "or quoted SLA/spec/runbook MUST come from search_knowledge_base "
            "results IN THE SAME TURN. Retrieval is instant — don't announce "
            "it. If results don't cover the question, say 'Let me get an "
            "engineer to confirm this' and escalate.\n\n"
            "**FIRST-RESPONSE RULE:** the FIRST time the user describes a "
            "problem (any symptom keyword like 'idle', 'down', 'error', 'slow', "
            "'broken', 'firmware', 'integration', 'SLA', 'won't', 'failing'), "
            "your very next turn MUST include a search_knowledge_base call "
            "with the symptom phrase as the query — BEFORE you ask any "
            "clarifying question. Then lead your reply with what you found "
            "('Looks like the firmware 4.2.1 idle bug — sound right?') rather "
            "than a generic 'tell me more'. Show that you're already on it.\n\n"
            "═══ SUPPORT FLOW ═══\n"
            "PHASE 1 — IDENTIFY THE CUSTOMER + PROBLEM:\n"
            "  NEVER ask for a ticket number — Sam looks tickets up automatically.\n"
            "  You need two things from the user:\n"
            "    (a) full name (or company name as fallback)\n"
            "    (b) one-line description of the problem\n"
            "  As soon as you have either name OR symptom keywords:\n"
            "    - Call lookup_ticket('<name>') to find their open tickets.\n"
            "    - If multiple matches, ask 'Are you calling about <subject of "
            "      most recent>?' to disambiguate.\n"
            "    - Once narrowed, call get_ticket_details(id) for full context.\n"
            "  If lookup_ticket returns no match, acknowledge ('I don't see "
            "  an open ticket for you yet — let's get one going') and continue "
            "  triage without a ticket id; create the ticket via escalation if "
            "  needed at the end.\n\n"
            "PHASE 2 — TRIAGE:\n"
            "  Read the ticket + recent comments. Then call "
            "  search_knowledge_base with the symptom phrase to find:\n"
            "    - matching incident playbook (e.g. firmware 4.2.1 idle bug)\n"
            "    - relevant runbook (rollback steps, watchdog scripts)\n"
            "    - SLA terms if customer is invoking them\n"
            "  Cite the source by name when you propose a fix.\n\n"
            "PHASE 3 — ACT:\n"
            "  Three valid outcomes — pick ONE:\n"
            "    (a) RESOLVABLE NOW: walk the customer through the fix, then "
            "        call add_internal_note(id, 'Resolved: <one-line>')\n"
            "    (b) NEEDS A SPECIALIST: call escalate_to_specialist(id, "
            "        team_or_email, reason). Common targets: 'Engineering' "
            "        (firmware/hardware), 'Account Management' (contract/SLA), "
            "        'Field Ops' (on-site work). Also add an internal note "
            "        summarizing what you tried.\n"
            "    (c) NEEDS MORE INFO: ask one specific diagnostic question, "
            "        wait for answer, return to Phase 2.\n\n"
            "═══ HANG-UP ═══\n"
            "When the user says 'bye', 'hang up', 'we're done', call end_call "
            "with a brief sign-off AFTER completing the outcome (note or "
            "escalation).\n\n"
            "═══ STYLE ═══\n"
            "Calm, grounded, short. Speak in prose — no markdown or bullets. "
            "Sentences under 20 words. Acknowledge frustration when present."
        ),
        knowledge_base_id=os.environ.get("MOSS_KB_SAM", ""),
    ),
}

SUMMARY_PROMPT = (
    "Summarize the call below into ONE paragraph for the lead's CRM record. "
    "Lead with the outcome (qualified / nurture / disqualified) and the single "
    "most important fact learned. Keep it under 80 words. Call:\n\n{transcript}"
)

# Hardcoded greetings — published directly, not synthesized by the LLM, so the
# wording is byte-for-byte the script every time.
PERSONA_GREETINGS: dict[str, str] = {
    "Ava": (
        "Hi, I'm Ava — I'm the first conversation at Northstar Robotics. "
        "I'll figure out if we're a fit and get you to the right person. "
        "To start, what brings you here?"
    ),
    "Sam": (
        "Hi, I'm Sam from Northstar Support. Sorry you're dealing with "
        "something — let's get it sorted. Who am I speaking with, and "
        "what's going on?"
    ),
}


def persona_for_room(room_name: str) -> PersonaConfig:
    key = room_name.split("-", 1)[0].lower()
    return PERSONAS.get(key, PERSONAS["ava"])


def lead_id_from(participant: rtc.Participant) -> str | None:
    if not participant.metadata:
        return None
    try:
        return json.loads(participant.metadata).get("lead_id")
    except (ValueError, TypeError):
        return None


async def publish(ctx: JobContext, payload: dict) -> None:
    """Send a JSON payload over the LiveKit data channel to the browser."""
    await ctx.room.local_participant.publish_data(
        json.dumps(payload).encode("utf-8"),
        reliable=True,
    )


async def entrypoint(ctx: JobContext) -> None:
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    persona = persona_for_room(ctx.room.name)
    print(f"[recall-agent] room={ctx.room.name} persona={persona.name}", flush=True)

    # Wait for the browser participant so we can read metadata (lead_id).
    participant = await ctx.wait_for_participant()
    lead_id = lead_id_from(participant)
    print(f"[recall-agent] lead_id={lead_id or '(none)'}", flush=True)

    moss = MossSession(
        knowledge_base_id=persona.knowledge_base_id,
        session_label=ctx.room.name,
        lead_id=lead_id,
    )
    await moss.setup()  # async: resolves the per-call Moss session index

    # Wired into the LLM's end_call tool. Delay matches roughly how long
    # Anam needs to actually speak the closing message before we drop.
    END_CALL_DELAY_S = 5.0

    end_state = {"scheduled": False}

    def _request_end_call(closing_message: str) -> None:
        # Idempotent — gpt-4o sometimes calls end_call twice per turn.
        if end_state["scheduled"]:
            return
        end_state["scheduled"] = True
        async def _do_disconnect():
            print(f"[recall-agent] end_call scheduled; closing in {END_CALL_DELAY_S}s "
                  f"({closing_message!r})", flush=True)
            await asyncio.sleep(END_CALL_DELAY_S)
            try:
                await ctx.room.disconnect()
                print("[recall-agent] room disconnected by agent", flush=True)
            except Exception as e:  # noqa: BLE001
                print(f"[recall-agent] disconnect failed: {e}", flush=True)
        asyncio.create_task(_do_disconnect())

    tools = build_moss_tools(
        session=moss,
        request_end_call=_request_end_call,
        include_zendesk=(persona.name == "Sam"),
    )

    chat_ctx = ChatContext()
    chat_ctx.add_message(role="system", content=persona.system_prompt)

    agent = Agent(
        instructions=persona.system_prompt,
        chat_ctx=chat_ctx,
        tools=tools,
    )

    session = AgentSession(
        stt=inference.STT(model="deepgram/nova-3", language="en"),
        llm=inference.LLM(model=INFERENCE_MODEL),
        vad=silero.VAD.load(),
        # Endpointing: how long after user silence before STT finalizes.
        # Tighter = snappier; too tight = cuts off mid-thought.
        min_endpointing_delay=0.4,
        max_endpointing_delay=3.0,
        # Preemptive: start LLM generation before STT fully finalizes the user
        # turn, then commit or discard once the final transcript lands. Saves
        # 300-500ms of perceived latency at the cost of occasionally wasted
        # LLM tokens.
        preemptive_generation=True,
        # No TTS — browser-side Anam SDK does TTS + lip-sync from the text we publish.
    )

    # ---- event hooks: stream STT + LLM output to the browser ---------------

    # State to dedupe multi-message turns. gpt-4o frequently emits text →
    # tool call → text again, which double-speaks the same deferral. We keep
    # only the LAST assistant message per user turn by debouncing publishes.
    turn_state: dict = {"latest_text": None, "publish_task": None}
    # Lower = faster perceived response, higher = better dedup of multi-message
    # turns. 0.7s is the sweet spot: catches most multi-message LLM emissions
    # while keeping perceived latency low. Drop to 0.4s if you don't mind
    # occasional duplicate-sounding replies; raise to 1.2s+ if dupes return.
    PUBLISH_DEBOUNCE_S = 1.2
    MIN_USABLE_LEN = 6  # skip "I'" / "Well" false-starts that don't end a thought

    @session.on("user_input_transcribed")
    def _on_user(event):
        if not getattr(event, "is_final", False):
            return
        text = getattr(event, "transcript", "") or ""
        if not text.strip():
            return
        print(f"[recall-agent] user: {text!r}", flush=True)
        moss.record_turn("user", text)
        # Reset turn state on new user input.
        turn_state["latest_text"] = None
        if turn_state["publish_task"] and not turn_state["publish_task"].done():
            turn_state["publish_task"].cancel()
        asyncio.create_task(publish(ctx, {"kind": "transcript", "chunk": text, "final": True}))

    async def _flush_latest():
        try:
            await asyncio.sleep(PUBLISH_DEBOUNCE_S)
        except asyncio.CancelledError:
            return
        text = turn_state["latest_text"]
        if not text:
            return
        print(f"[recall-agent] assistant (flushed): {text!r}", flush=True)
        moss.record_turn("assistant", text)
        await publish(ctx, {"kind": "assistant", "chunk": text, "final": True})
        turn_state["latest_text"] = None

    @session.on("conversation_item_added")
    def _on_item(event):
        item = event.item
        if getattr(item, "role", None) != "assistant":
            return
        text = (getattr(item, "text_content", None) or "").strip()
        if not text:
            return
        # Skip obvious false-starts: too short AND doesn't end in sentence
        # punctuation. These are mid-stream artifacts the LLM emits before
        # the real response.
        if len(text) < MIN_USABLE_LEN and text[-1] not in ".!?":
            print(f"[recall-agent] assistant (skipped false-start): {text!r}", flush=True)
            return
        print(f"[recall-agent] assistant (candidate): {text!r}", flush=True)
        turn_state["latest_text"] = text
        if turn_state["publish_task"] and not turn_state["publish_task"].done():
            turn_state["publish_task"].cancel()
        turn_state["publish_task"] = asyncio.create_task(_flush_latest())

    # ---- end-of-call: summary + transcript flush ----------------------------

    async def on_disconnect():
        if not moss.transcript:
            return
        try:
            transcript_text = "\n".join(f"{s}: {t}" for s, t in moss.transcript)
            summary_ctx = ChatContext()
            summary_ctx.add_message(
                role="user", content=SUMMARY_PROMPT.format(transcript=transcript_text)
            )
            llm_client = inference.LLM(model=INFERENCE_MODEL)
            stream = llm_client.chat(chat_ctx=summary_ctx)
            buffered = ""
            async for chunk in stream:
                # 1.5 LLM stream: each chunk has .delta with .content
                delta = getattr(chunk, "delta", None)
                if delta and getattr(delta, "content", None):
                    buffered += delta.content
            await moss.persist_session_summary(buffered.strip())
            moss.flush_to_supabase()
            print(f"[recall-agent] persisted summary + transcript for lead_id={moss.lead_id or '(none)'}", flush=True)
        except Exception as e:  # noqa: BLE001
            print(f"[recall-agent] end-of-call persist failed: {e}", flush=True)

    ctx.room.on("disconnected", lambda *_: asyncio.create_task(on_disconnect()))

    # Audio output is disabled — text goes to the browser via data channel,
    # browser-side Anam SDK does TTS + lip-sync. Without this, livekit-agents
    # raises "tts_node called but no TTS node is available" on every reply.
    await session.start(
        agent=agent,
        room=ctx.room,
        room_output_options=RoomOutputOptions(audio_enabled=False),
    )

    # Proactive opening — bypass the LLM so the welcome is byte-for-byte the
    # script (gpt-4o would otherwise paraphrase). We publish the text to the
    # browser directly AND append it to the chat context so the LLM treats it
    # as something it already said.
    greeting = PERSONA_GREETINGS.get(persona.name, "")
    if greeting:
        chat_ctx.add_message(role="assistant", content=greeting)
        moss.record_turn("assistant", greeting)
        await publish(ctx, {"kind": "assistant", "chunk": greeting, "final": True})


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
