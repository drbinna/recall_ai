import { Link } from "react-router";

const memoryLayers = [
  {
    n: "01",
    name: "Knowledge memory",
    stores: "What the agent knows about Northstar — product specs, pricing, runbooks, SLAs, escalation matrix.",
    where: "Moss indexes — recall-ava, recall-sam",
    persists: "Forever — seeded at build time. Semantic, so 'auger jam' matches 'conveyor obstruction' even though no keyword overlaps.",
  },
  {
    n: "02",
    name: "Customer identity",
    stores: "Who each lead is — name, company, email, plus fuzzy variants of all three.",
    where: "Moss recall-leads index + Supabase leads table",
    persists: "Calls, devices, and STT errors. 'b@usgoblin' still matches 'obi@usegoblin' because embeddings carry meaning, not literal characters.",
  },
  {
    n: "03",
    name: "Conversation",
    stores: "Every turn, every tool call, every retrieved snippet — auditable in SQL.",
    where: "Supabase lead_messages + lead_events tables",
    persists: "Forever. The durable, queryable record of what was said and done.",
  },
  {
    n: "04",
    name: "Session",
    stores: "Just what happened in THIS call, so the agent doesn't ask the same question twice.",
    where: "Moss per-call session index",
    persists: "The call. Discarded on hangup. Lightweight working memory.",
  },
];

const flowSteps = [
  {
    actor: "Browser",
    detail: "User clicks Talk to Ava. Anam mounts the avatar; LiveKit connects to a fresh WebRTC room.",
  },
  {
    actor: "LiveKit Cloud",
    detail: "Dispatches the room name to the agent worker. Mints short-lived JWTs via a Supabase Edge Function.",
  },
  {
    actor: "Agent worker (ECS)",
    detail: "Spins up a Python subprocess. Loads the persona prompt (Ava or Sam). Streams audio to Deepgram for STT via LiveKit Inference.",
  },
  {
    actor: "LLM (gpt-4o)",
    detail: "Decides what to do next: call a tool (search KB, lookup lead, create lead, drop Zendesk note) or speak.",
  },
  {
    actor: "Moss",
    detail: "Retrieves: semantic KB results, prior-lead match, prior-call summary. The LLM is grounded in what came back.",
  },
  {
    actor: "Supabase",
    detail: "Writes the durable state: new lead row, transcript chunks, tool-call events. Queryable from anywhere.",
  },
  {
    actor: "Anam",
    detail: "Renders the spoken response: text streams over the LiveKit data channel; Anam handles the TTS + lip-sync in the browser.",
  },
];

const demoScripts = [
  {
    title: "The returning-customer recognition",
    subtitle: "The most demonstrable proof that Recall remembers.",
    steps: [
      {
        label: "Call 1",
        body: "Click Talk to Ava. Say: 'Hi, I'm Obi from Goblin Labs. We're looking at warehouse automation. My email is obi@usegoblin.xyz.' Watch the Supabase leads table — a new row appears in real time.",
      },
      {
        label: "Hang up",
        body: "Wait 60 seconds. (Or don't — Recall doesn't care about the gap.)",
      },
      {
        label: "Call 2",
        body: "Click Talk to Ava again. Say only: 'Hi, this is Obi at Goblin again.' Don't repeat your email. Don't re-spell the company. Let speech-to-text mangle it.",
      },
      {
        label: "The moment",
        body: "Ava replies: 'Welcome back, Obi — I've got your notes from last time. You were looking at warehouse automation. Want to pick up where we left off?' No new row in Supabase. Same lead ID. Same conversation thread.",
      },
    ],
  },
  {
    title: "The typo demo",
    subtitle: "Why semantic memory beats SQL.",
    steps: [
      {
        label: "Setup",
        body: "Same lead as above is already in the system.",
      },
      {
        label: "Call 3",
        body: "Intentionally misspell your email or pronounce your name oddly. Say 'obi at yousegoblin' or 'b@usgoblin'.",
      },
      {
        label: "The moment",
        body: "Ava still finds you. SQL LIKE would have failed; Moss embeddings catch the semantic match. This is the whole reason customer identity sits in Moss and not just Postgres.",
      },
    ],
  },
  {
    title: "Sam grounds answers in real tickets",
    subtitle: "Memory + retrieval + action surface.",
    steps: [
      {
        label: "Setup",
        body: "Sam has read access to Zendesk and a Moss index seeded with runbook PDFs (parsed by Unsiloed).",
      },
      {
        label: "Call",
        body: "Click Talk to Sam. Don't give him a ticket number. Just say your name and the problem: 'Hi, this is Obi from Goblin Labs. Conveyor 7 is jamming after the firmware update.'",
      },
      {
        label: "The moment",
        body: "Sam looks up your open tickets live, picks the right one, reads the firmware rollback runbook from the PDF, walks you through it, then drops an internal note back into Zendesk that says '[Sam · Recall AI] Spoke with Obi, walked through rollback procedure — escalating to Field Ops if not resolved by EOD.' Check Zendesk in another tab.",
      },
    ],
  },
];

const sponsors = [
  {
    name: "Anam",
    role: "Avatar + browser-side TTS",
    why: "Lip-synced persona faces that talk in real time. We feed text over the LiveKit data channel; Anam handles TTS + animation in the browser.",
    integration: "@anam-ai/js-sdk with disableInputAudio + streamMessageChunk for chunked, low-latency speech.",
  },
  {
    name: "LiveKit",
    role: "Voice transport + agent runtime + LLM/STT inference",
    why: "One vendor for WebRTC rooms, server-side agent dispatch, AND access to gpt-4o + Deepgram via LiveKit Inference. No separate provider keys to juggle.",
    integration: "livekit-client (browser), livekit-agents 1.5 (Python, AgentSession + @function_tool), LiveKit Cloud for dispatch.",
  },
  {
    name: "Moss",
    role: "Semantic memory across knowledge, leads, and sessions",
    why: "The hardest part of voice AI is recognizing customers despite STT drift. Moss embeddings catch 'b@usgoblin' → 'obi@usegoblin' where SQL fails.",
    integration: "inferedge-moss-core, three indexes (recall-ava, recall-sam, recall-leads), per-call session indexes scoped to the room.",
  },
  {
    name: "Unsiloed",
    role: "PDF → Moss chunk pipeline",
    why: "Sam reads real runbook PDFs (firmware release notes, escalation matrices, SLA terms). Unsiloed parses them into clean, semantically-meaningful chunks.",
    integration: "unsiloed_sdk.UnsiloedClient, batched in ingest_pdf_to_moss.py. Runs offline; chunks land in the recall-sam Moss index.",
  },
  {
    name: "Supabase",
    role: "Durable state + Edge Function for token minting",
    why: "Postgres for the leads/messages/events/meetings tables. Edge Function (Hono on Deno) mints short-lived Anam + LiveKit JWTs so secrets never reach the browser.",
    integration: "service-role key on the agent, anon key + JWT in the browser, RLS-friendly schema across 4 tables.",
  },
  {
    name: "AWS",
    role: "Frontend + agent hosting",
    why: "Amplify Hosting for the React frontend (auto-deploys from GitHub). ECS Express Mode for the long-running Python agent worker. ECR for the image, CloudWatch for logs.",
    integration: "amplify.yml pinned to pnpm 9 (v10's install-script gate bricked the build). ECS Express Mode replaced App Runner after April 2026 EOL.",
  },
];

export default function Docs() {
  return (
    <div className="min-h-screen w-full bg-black text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      {/* Top nav */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-8 py-7">
        <Link to="/" className="text-[15px] font-semibold tracking-[0.02em] text-white">
          Recall
        </Link>
        <Link
          to="/"
          className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45 transition-colors hover:text-white"
        >
          ← Landing
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-8 pb-32">
        {/* Hero */}
        <section className="pt-12 pb-20">
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
            How Recall works · v0.1
          </div>
          <h1 className="mt-4 text-[40px] font-medium leading-[1.1] tracking-tight md:text-[56px]">
            Voice agents that <span className="text-[#ef2b3b]">remember</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-white/70 md:text-[19px]">
            Most voice agents demo well, then fail when the customer asks a real
            question or calls back next week. Recall fixes both — every reply is
            grounded in retrieved snippets, and every customer is recognized
            across calls even when speech-to-text gets their name wrong.
          </p>
        </section>

        {/* Memory layers */}
        <section className="border-t border-white/10 pt-16">
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
            The architecture
          </div>
          <h2 className="mt-3 text-[28px] font-medium tracking-tight md:text-[36px]">
            Four layers of memory
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[16px]">
            Memory isn't one store — it's a stack. Each layer has a different
            shape, lifetime, and access pattern. The split is what keeps
            hallucinations bounded and state durable.
          </p>

          <div className="mt-10 flex flex-col gap-6">
            {memoryLayers.map(layer => (
              <div
                key={layer.n}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-colors hover:border-white/20 hover:bg-white/[0.04]"
              >
                <div className="flex items-baseline gap-4">
                  <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#ef2b3b]">
                    {layer.n}
                  </div>
                  <h3 className="text-[18px] font-medium tracking-tight md:text-[20px]">
                    {layer.name}
                  </h3>
                </div>
                <p className="mt-4 text-[14px] leading-relaxed text-white/75 md:text-[15px]">
                  {layer.stores}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/40">
                      Where
                    </div>
                    <div className="mt-1 text-[13px] text-white/70">{layer.where}</div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/40">
                      Persists
                    </div>
                    <div className="mt-1 text-[13px] text-white/70">{layer.persists}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Flow */}
        <section className="border-t border-white/10 pt-16 mt-20">
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
            Request lifecycle
          </div>
          <h2 className="mt-3 text-[28px] font-medium tracking-tight md:text-[36px]">
            What happens when you click Talk to Ava
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[16px]">
            Cross-vendor on purpose: each layer does the one thing it's best at.
            Hallucinations are bounded (LLM only speaks from retrieved
            snippets), state is durable (Postgres, not a vector DB), lookups are
            fuzzy (Moss catches STT drift).
          </p>

          <ol className="mt-10 flex flex-col gap-4">
            {flowSteps.map((step, i) => (
              <li
                key={step.actor}
                className="flex gap-5 rounded-xl border border-white/8 bg-white/[0.02] p-5"
              >
                <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#ef2b3b]">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="flex-1">
                  <div className="text-[14px] font-medium text-white">{step.actor}</div>
                  <div className="mt-1 text-[13px] leading-relaxed text-white/65">
                    {step.detail}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Demo scripts */}
        <section className="border-t border-white/10 pt-16 mt-20">
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
            Try it yourself
          </div>
          <h2 className="mt-3 text-[28px] font-medium tracking-tight md:text-[36px]">
            Three demos that prove memory
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[16px]">
            Each script takes under two minutes. Open the Supabase or Zendesk
            dashboard in another tab to see the receipts land in real time.
          </p>

          <div className="mt-10 flex flex-col gap-10">
            {demoScripts.map(demo => (
              <div key={demo.title}>
                <h3 className="text-[20px] font-medium tracking-tight md:text-[22px]">
                  {demo.title}
                </h3>
                <p className="mt-1 text-[13px] italic text-white/55">{demo.subtitle}</p>
                <div className="mt-5 flex flex-col gap-3">
                  {demo.steps.map((s, i) => (
                    <div
                      key={i}
                      className="flex gap-5 rounded-xl border border-white/8 bg-white/[0.02] p-5"
                    >
                      <div className="w-20 shrink-0 font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef2b3b]">
                        {s.label}
                      </div>
                      <div className="flex-1 text-[13px] leading-relaxed text-white/75">
                        {s.body}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Sponsor stack */}
        <section className="border-t border-white/10 pt-16 mt-20">
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
            Built on
          </div>
          <h2 className="mt-3 text-[28px] font-medium tracking-tight md:text-[36px]">
            Hackathon sponsor stack
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[16px]">
            Every box on the architecture diagram is a sponsor we leaned on.
            Each one owns the slice it's best at — and the split is what makes
            Recall actually shippable.
          </p>

          <div className="mt-10 flex flex-col gap-5">
            {sponsors.map(s => (
              <div
                key={s.name}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.03] to-white/[0.01] p-6 transition-colors hover:border-[#ef2b3b]/40"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="text-[22px] font-medium tracking-tight">{s.name}</h3>
                  <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef2b3b]">
                    {s.role}
                  </div>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed text-white/75">{s.why}</p>
                <div className="mt-4 border-t border-white/10 pt-3 font-mono text-[11px] leading-relaxed text-white/50">
                  {s.integration}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Outro */}
        <section className="mt-24 border-t border-white/10 pt-10">
          <div className="text-[12px] uppercase tracking-[0.3em] text-white/45">
            Try the live demo
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#ef2b3b] px-5 py-2 text-[13px] font-medium text-white shadow-[0_0_30px_rgba(239,43,59,0.35)] transition-transform hover:-translate-y-0.5"
            >
              <span className="inline-block h-2 w-2 rounded-full bg-white" />
              Back to landing
            </Link>
            <Link
              to="/live"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/5"
            >
              Open /live test page
            </Link>
          </div>
          <div className="mt-10 font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">
            Recall · v0.1
          </div>
        </section>
      </main>
    </div>
  );
}
