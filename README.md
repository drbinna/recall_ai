# Recall

**Voice agents that search, act, and remember.** Deploy named personas across
sales and support. They ground every answer in your knowledge base, write to
your real systems, and recognize the customer next time they call.

The live demo runs for **Northstar Robotics**, a fictional warehouse-automation
company:

- **Ava (Lead Gen)** — qualifies inbound leads, captures them in Supabase,
  remembers them across sessions
- **Sam (Support)** — reads Zendesk tickets, parses runbook PDFs via Unsiloed,
  drops internal notes, escalates to specialists

---

## Architecture

```
   Browser (React/Vite)                        Supabase Edge Function
   ├─ @anam-ai/js-sdk          ┌──────────┐    ├─ /anam/session-token
   ├─ livekit-client      ◀───▶│ Hono on  │    ├─ /livekit/token
   └─ data-channel glue        │  Deno    │    └─ runs in Supabase
                               └──────────┘
                                    ▲
                                    │ short-lived JWTs
                                    │
   LiveKit Cloud  ◀─── voice  ──────┘
        ▲
        │ long-poll dispatch
        ▼
   Python agent worker (Docker)
   ├─ livekit.agents.inference (LLM + STT gateway via LiveKit Cloud)
   ├─ deepgram/nova-3        — STT (via LiveKit Inference)
   ├─ openai/gpt-4o          — LLM (via LiveKit Inference)
   ├─ Moss                   — semantic KB + lead-lookup + session memory
   ├─ Supabase service-role  — CRM (leads, messages, events, meetings)
   ├─ Zendesk REST           — Sam's action surface
   └─ Unsiloed               — PDF → Moss ingestion pipeline
```

### Why the split?

- **LLM owns the decisions** (which tool to call, what to say)
- **Moss owns the semantic recall** (KB lookup, returning-lead match, prior-call summaries)
- **Supabase owns the durable state** (lead rows, transcripts, queues — everything queryable in SQL)
- **Anam owns the avatar + TTS** in the browser (lip-sync to text we publish over the data channel)
- **LiveKit owns the voice transport + agent dispatch**

This means: hallucinations are bounded (LLM can only speak from retrieved snippets), state is durable (Postgres, not a vector DB), and lookups are fuzzy-tolerant (Moss embeddings catch STT drift like `b@usgoblin` → `obi@usegoblin`).

---

## Tech stack

| Layer | Provider | Used for |
|---|---|---|
| Frontend | React + Vite | Landing page + `/live` demo |
| Avatar / TTS | Anam JS SDK | Persona face, lip-sync, voice in browser |
| Voice transport | LiveKit Cloud | WebRTC rooms, mic capture, data channel |
| Agent runtime | livekit-agents (Python 1.5) | Per-call subprocess + tool dispatch |
| LLM | OpenAI gpt-4o (via LiveKit Inference) | Conversation + tool-calling |
| STT | Deepgram nova-3 (via LiveKit Inference) | Real-time speech-to-text |
| Memory | Moss | Semantic KB, lead lookup, per-call session, prior-call summaries |
| Durable state | Supabase Postgres | `leads`, `lead_messages`, `lead_events`, `meeting_requests` |
| Edge Function | Supabase (Deno + Hono) | Anam token mint, LiveKit JWT mint |
| Support tickets | Zendesk REST API | Sam's lookup / note / escalate actions |
| PDF ingestion | Unsiloed | Parse real PDFs (runbooks, contracts) → Moss |
| Containerization | Docker / Docker Compose | Agent worker (Python 3.12 Linux) |

---

## Local dev

```bash
# Frontend
pnpm install
cp .env.example .env.local        # fill in browser keys (see "Env" below)
pnpm dev                          # http://localhost:5173

# Agent worker (in another terminal)
cd agent
cp .env.example .env              # fill in server keys
docker compose up agent           # long-polls LiveKit Cloud
```

Open http://localhost:5173/ for the landing page; click **Talk to Ava** or
**Talk to Sam**. Sessions take ~3–5s to come online (cold-start for the Anam
persona stream + the agent subprocess).

### Seed the knowledge bases (one-time, before first run)

```bash
cd agent
docker compose run --rm agent python build_index.py --persona ava /seed-docs/ava
docker compose run --rm agent python build_index.py --persona sam /seed-docs/sam
docker compose run --rm agent python backfill_leads_to_moss.py
```

### Ingest a real PDF into Sam's KB

```bash
mkdir -p pdfs && cp /path/to/runbook.pdf pdfs/
docker compose run --rm -v $(pwd)/../pdfs:/pdfs agent \
    python ingest_pdf_to_moss.py --persona sam /pdfs/runbook.pdf
```

Unsiloed parses the PDF; chunks land in `recall-sam` indexed for semantic
retrieval. Sam can cite them within seconds.

---

## AWS deployment

Two pieces ship to AWS: the static **frontend** on **Amplify Hosting**, and the
**agent worker** container on **ECS Express Mode** (the App Runner replacement
AWS launched after stopping App Runner intake in April 2026). Everything else
(Supabase, Moss, Zendesk, Anam, LiveKit Cloud) stays on its own managed cloud.

| Component | AWS service | Why |
|---|---|---|
| Frontend (React SPA) | **AWS Amplify Hosting** | Auto-deploy from GitHub, global edge cache, SPA rewrite rules |
| Agent worker | **ECS Express Mode** | Long-running container with simplified ECS config; replaces App Runner |
| Container image | **ECR** | Private Docker registry the ECS task pulls from |
| Logs | **CloudWatch** | Aggregated agent stdout/stderr (JSON, queryable) |
| IAM | **`cli-deployer` user** | Local CLI auth for ECR push (ECR + ECS + CloudWatch Logs Full Access) |

Lambda is intentionally **not** an option for the agent — LiveKit Agents
sessions are long-running (15+ minute calls possible) and need warm
subprocess pools. ECS Express Mode is the right fit.

### Step 1 — frontend (Amplify Hosting, auto-deploy from GitHub)

```
AWS Console → Amplify → Create new app → Deploy from Git → GitHub → drbinna/recall_ai → main
```

Amplify reads `amplify.yml` from the repo root (committed). Key build notes:

- **pnpm pinned to v9** in `amplify.yml`. pnpm 10's `ERR_PNPM_IGNORED_BUILDS`
  gate refuses to compile native deps (`@tailwindcss/oxide`, `esbuild`) on
  Amplify's build image even with `.npmrc` whitelists. Pinning to 9 sidesteps
  the fight.
- **Install flag**: `pnpm install --no-frozen-lockfile`. The lockfile carries
  legacy `pnpm.overrides` references that v10 doesn't match against; v9 with
  `--no-frozen-lockfile` regenerates cleanly.

Set these env vars in **Amplify → App settings → Environment variables** (baked
into `dist/` at build time):

| Key | Source |
|---|---|
| `VITE_SUPABASE_URL` | `.env.local` |
| `VITE_SUPABASE_ANON_KEY` | `.env.local` |
| `VITE_LIVEKIT_URL` | `.env.local` |
| `VITE_ANAM_PERSONA_AVA` | `.env.local` |
| `VITE_ANAM_PERSONA_SAM` | `.env.local` |

For React Router routes to load on direct visit (e.g. `/live`), add a rewrite
in **App settings → Rewrites and redirects**:

| Source | Target | Type |
|---|---|---|
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp\|mp4)$).*$/>` | `/index.html` | `200 (Rewrite)` |

Every push to `main` auto-rebuilds and deploys. ~3 min end to end.

### Step 2 — agent worker (ECR + ECS Express Mode)

Build and push the image from your laptop (App Runner-style source-build from
GitHub is no longer available; new accounts also can't use CloudShell during
verification, so local CLI is the path):

```bash
# Authenticate the CLI (one time) — use an IAM user, not root
aws configure   # paste IAM access key for cli-deployer
aws configure set region us-east-1

cd agent

aws ecr create-repository --repository-name recall-agent --region us-east-1

aws ecr get-login-password --region us-east-1 | \
    docker login --username AWS --password-stdin <acct>.dkr.ecr.us-east-1.amazonaws.com

# IMPORTANT: --platform linux/amd64 (Mac defaults to arm64; ECS Fargate is amd64)
docker buildx build --platform linux/amd64 -t recall-agent:latest .

# Tag + push. Use literal strings, not `$VAR:latest` — zsh's :l modifier
# silently rewrites `$VAR:latest` → `${VAR}atest` (drops the colon + l).
docker tag recall-agent:latest <acct>.dkr.ecr.us-east-1.amazonaws.com/recall-agent:latest
docker push <acct>.dkr.ecr.us-east-1.amazonaws.com/recall-agent:latest
```

Then create the service in the console:

```
AWS Console → Elastic Container Service → Express Mode → Create
```

- **Image URI**: `<acct>.dkr.ecr.us-east-1.amazonaws.com/recall-agent:latest`
- **Task execution role** + **Infrastructure role**: leave as "Create new role"
- **Additional configurations → Environment variables**: paste all 14 keys from
  `agent/.env` (see "Env keys" table below). Use **Environment variable** value
  type for everything — promote sensitive ones to Secrets Manager later.
- **Networking**: outbound-only. The agent only initiates connections to
  LiveKit Cloud, Moss, Supabase, Zendesk, Anam. No inbound port needed.
- Click **Create**. Service goes `PROVISIONING → PENDING → RUNNING` in ~90s.

Confirm by checking **Logs** for the line:

```json
{"message": "registered worker", "url": "wss://...livekit.cloud", ...}
```

That's the agent long-polling LiveKit Cloud. Every browser call dispatches a
fresh subprocess inside the task.

#### Redeploying the agent after a code change

Currently manual — rebuild + push the image, then in ECS Express Mode click
**Update service** to trigger a rolling redeploy (it pulls `:latest` again).
Wire CodePipeline → CodeBuild later for push-to-deploy on the agent.

### Step 3 — Supabase Edge Function

Unchanged across deployments. The browser's `VITE_SUPABASE_URL` already points
at the live Edge Function; Amplify hosting doesn't affect that.

---

## Env keys (where each one lives)

| Key | Lives in | Layer |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `.env.local` | Browser (public) |
| `VITE_LIVEKIT_URL` | `.env.local` | Browser (public) |
| `VITE_ANAM_PERSONA_AVA`, `VITE_ANAM_PERSONA_SAM` | `.env.local` | Browser (public) |
| `ANAM_API_KEY`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Supabase secrets | Edge Function (server-only) |
| `LIVEKIT_*`, `MOSS_*`, `SUPABASE_*`, `ZENDESK_*`, `UNSILOED_API_KEY`, `RECALL_LLM_MODEL` | `agent/.env` (local) → ECS Express Mode env vars (prod) | Agent (server-only) |

⚠️ **Never** put `SUPABASE_SERVICE_ROLE_KEY` or any `_SECRET` / `_API_KEY` in
the browser bundle. The split above keeps server secrets out of `dist/`.

---

## Project structure

```
.
├── src/                       # React frontend (Vite)
│   ├── app/
│   │   ├── App.tsx            # Landing page (Northstar story + Ava/Sam blocks)
│   │   ├── pages/Live.tsx     # /live demo page
│   │   ├── components/
│   │   │   ├── anam/
│   │   │   │   ├── AnamLiveSession.tsx     # JS SDK avatar with talk()/stream
│   │   │   │   ├── InlineLiveSession.tsx   # Talk-to-X button → mounts session
│   │   │   │   └── AnamAvatar.tsx          # (legacy) embed widget
│   │   │   └── livekit/useLiveKitRoom.ts   # Room connect + data channel
│   │   └── lib/api.ts         # Typed wrappers for Edge Function endpoints
│   └── imports/               # Hero video + persona portraits
├── supabase/
│   ├── functions/make-server-ded60d15/
│   │   └── index.ts           # Hono app: Anam token + LiveKit JWT mint
│   └── migrations/            # SQL schema for leads / messages / events / meeting_requests
├── agent/                     # Python LiveKit agent worker (Docker)
│   ├── main.py                # Entrypoint: persona dispatch, AgentSession, lifecycle
│   ├── moss_tools.py          # @function_tool registrations for Moss + Supabase + Zendesk
│   ├── supabase_client.py     # Lead insert/lookup with Moss-backed dedup
│   ├── zendesk_client.py      # Zendesk REST wrapper (search/get/note/escalate)
│   ├── ingest_pdf_to_moss.py  # Unsiloed PDF → Moss chunk pipeline
│   ├── build_index.py         # Seed a Moss KB from markdown
│   ├── backfill_leads_to_moss.py
│   ├── Dockerfile             # python:3.12-slim + ffmpeg
│   └── docker-compose.yml
└── seed-docs/                 # Markdown seeded into Moss per persona
    ├── ava/                   # Pricing, product specs, customer briefs, SLAs
    └── sam/                   # Incident playbooks, runbooks, escalation matrix
```

---

## License

MIT.
