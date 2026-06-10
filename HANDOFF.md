# HANDOFF — Recall (Goblin Labs)

Pickup notes for a fresh Claude session. Read this first, then `README.md` for
the long-form pitch (note: README is partly stale on architecture — see
"Architecture (current)" below for the real picture).

---

## 1. Where to start

1. Read this file.
2. `git log -10 --oneline` — most recent work is the Anam legacy-token migration.
3. Open the repo in the editor and skim:
   - `src/app/lib/ava-persona.ts` — Ava's system prompt + tool schemas (source of truth)
   - `src/app/components/anam/AnamLiveSession.tsx` — the live avatar mount
   - `supabase/functions/make-server-ded60d15/index.ts` — edge function (session token + tool dispatcher)
4. Check `.env.local` for the six `VITE_ANAM_*` slots — the Anam IDs need to be
   populated for the avatar to mount. See "Open thread" below.

---

## 2. What this is

**Recall** is the product: voice-first AI avatar personas that remember every
caller, call tools (CRM, calendar, ticketing, knowledge base), and speak the
result. Built by **Goblin Labs** (`usegoblin.xyz`). Tagline: *"The next decade
of agents will look more like people."*

The repo is a single Vite app with three routes:

| Route | Purpose |
|---|---|
| `/` | Landing page (marketing + inline "Talk to X" buttons) |
| `/live` | Full-screen Anam session for a chosen persona |
| `/docs` | Walkthrough of how memory works + sponsor stack |

---

## 3. The personas

The avatars are **demos of the product, pointed at the product itself** — they
qualify leads for Goblin Labs / Recall rather than for a fictional customer.

| Persona | Role | What she does |
|---|---|---|
| **Ava** | Lead Gen | Qualifies inbound leads for Goblin Labs / Recall. ICP rubric and playbook live in `AVA_SYSTEM_PROMPT` in `src/app/lib/ava-persona.ts`. Should call tools like `recall_prior_context`, `lookup_company`, `check_icp_fit`, `search_case_studies`, `book_meeting`, `save_lead`, `flag_for_human`. |
| **Sam** | Support | Reads Zendesk tickets, parses runbook PDFs via Unsiloed, drops internal notes, escalates. System prompt + tool schemas not yet authored — only Ava is fully wired. |
| **Zekhtar** | Desktop co-pilot | Separate download (macOS native). Not an Anam session — landing-page link only. |

---

## 4. Architecture (current)

The README still shows the old LiveKit-relay picture. Reality after commits
`d085a5d` ("Move conversational brain onto Anam, drop LiveKit relay") and
`6c320e7` ("Add Ava tool dispatcher to edge function, drop LiveKit route"):

```
   Browser (React/Vite)
   ├─ @anam-ai/js-sdk           ──▶  Anam Cloud (avatar + voice + llm)
   │      │                            │
   │      │ session token                │ tool-call events
   │      ▼                            ▼
   │   Supabase Edge Function        registerToolCallHandler() in
   │   ├─ /anam/session-token        AnamLiveSession.tsx → callTool()
   │   └─ /ava/tools (dispatcher)
   │
   └─ Supabase Postgres (leads, messages, memory, kv)
```

- **Anam** owns avatar + voice + LLM + tool *invocation*. The persona is now
  defined inline at session-token time (`name`, `avatarId`, `voiceId`, `llmId`,
  `systemPrompt`) — the legacy `{ personaId, brain }` override was removed.
- **Supabase Edge Function** (`make-server-ded60d15`) mints session tokens and
  runs the tool dispatcher when Ava emits a tool call.
- **No LiveKit, no Python agent worker** anymore. There's an `agent/` directory
  with leftover Docker bits — kept around but not in the runtime path.

---

## 5. File map (the load-bearing ones)

```
src/
├─ main.tsx                              # router: /, /live, /docs
├─ app/
│  ├─ App.tsx                            # landing page; reads VITE_ANAM_*_AVA/SAM
│  ├─ pages/
│  │  ├─ Live.tsx                        # full Anam session for the chosen persona
│  │  └─ Docs.tsx                        # /docs walkthrough
│  ├─ components/anam/
│  │  ├─ AnamLiveSession.tsx             # core: mints token, mounts <video>
│  │  ├─ InlineLiveSession.tsx           # landing-page "Talk to X" button
│  │  └─ AnamAvatar.tsx                  # legacy widget, unused on /live
│  └─ lib/
│     ├─ ava-persona.ts                  # AVA_SYSTEM_PROMPT + AVA_TOOL_SCHEMAS + avaPersonaConfig()
│     ├─ api.ts                          # edgePost(), fetchAnamSessionToken()
│     └─ tools.ts                        # callTool() → edge function dispatcher
supabase/functions/make-server-ded60d15/
├─ index.ts                              # Hono app: /anam/session-token + tool dispatcher
└─ kv_store.ts                           # KV helpers (Supabase)
.env.local                               # six VITE_ANAM_* IDs + Supabase URL/key
HANDOFF.md                               # this file
```

---

## 6. Open thread (where we stopped)

**Anam removed legacy session tokens.** Error in the browser:
> Anam session error: Legacy session tokens are no longer supported. Please define your persona when creating your session token.

What landed in the last session:
- Rewrote `avaPersonaConfig` to return the inline shape `{ name, avatarId, voiceId, llmId, systemPrompt }`.
- Switched `AnamLiveSession`, `InlineLiveSession`, `Live.tsx`, `App.tsx` to read three IDs per persona instead of one personaId.
- Renamed env vars: `VITE_ANAM_PERSONA_AVA` → `VITE_ANAM_{AVATAR,VOICE,LLM}_AVA` (same for SAM). Old personaIds kept commented in `.env.local` for reference.
- Rewrote `AVA_SYSTEM_PROMPT` from "Northstar Robotics" (fictional warehouse-automation customer) to "Goblin Labs / Recall" — Ava now qualifies leads for the product she's a demo of.

**What still needs to happen:**

1. **Fill in `.env.local`** with six Anam IDs (avatar / voice / llm × Ava / Sam),
   pulled from the Anam dashboard → persona detail page. Until populated, the
   inline "Talk to" buttons hide themselves and `/live` shows the legacy-token
   error.
2. **Tool calling is temporarily disabled.** The legacy shape was the tool
   delivery vehicle; the `registerToolCallHandler` loop was removed from
   `AnamLiveSession.tsx`. The edge-function tool dispatcher and `callTool`
   client are untouched and ready to reconnect once we know Anam's new
   tool-delivery mechanism. Action: check Anam docs / SDK for how tool schemas
   attach to inline persona configs (likely a `tools` field on
   `personaConfig`).
3. **Sam's system prompt** is not authored yet. Mirror the Ava structure for
   support (Zendesk + Unsiloed runbook lookup) when ready.
4. **Landing copy at `src/app/App.tsx:178`** still names "Northstar Robotics" as
   the demo customer — inconsistent with Ava's new Goblin Labs persona. Swap to
   reference Goblin Labs.
5. **README** is stale on architecture (still shows LiveKit relay + Python
   agent). Update the diagram and tech stack to match section 4 above.

---

## 7. How to test

```bash
pnpm dev        # vite dev server
pnpm build      # production build (CI-grade typecheck)
```

- Landing page: `http://localhost:5173/`
- Full demo: `http://localhost:5173/live`
- Memory walkthrough: `http://localhost:5173/docs`

Deployed via AWS Amplify — pushes to `main` trigger a redeploy automatically.

---

## 8. Conventions

- Don't add features or comments beyond what the task requires (per repo CLAUDE.md style — terse).
- Prefer editing existing files over creating new ones.
- Tools the agent reaches for: `Edit`/`Read`/`Write` over `bash sed`/`cat`.
- Never use `git --no-verify`. Commits are signed with the Claude co-author
  trailer (see recent commits for format).
