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

Two pieces ship to AWS: the static **frontend** and the **agent worker**
container. Everything else (Supabase, Moss, Zendesk, Anam, LiveKit Cloud)
stays on its own managed cloud.

### Recommended layout

| Component | AWS service | Why |
|---|---|---|
| Frontend (React SPA) | **S3 + CloudFront** *or* **AWS Amplify** | Static hosting + global edge cache |
| Agent worker | **ECS Fargate** *or* **App Runner** | Long-running container, outbound-only network, autorestart |
| Container image | **ECR** | Private Docker registry the agent pulls from |
| Secrets | **Secrets Manager** *or* **SSM Parameter Store** | Inject env vars at task launch (don't bake into image) |
| Logs | **CloudWatch** | Aggregated agent stdout/stderr |

Lambda is intentionally **not** an option for the agent — LiveKit Agents
sessions are long-running (15+ minute calls possible) and need warm
subprocess pools. Fargate or App Runner are the right fit.

### Step 1 — frontend (S3 + CloudFront)

```bash
pnpm build                            # produces dist/
aws s3 mb s3://recall-frontend        # create bucket (one time)
aws s3 sync dist/ s3://recall-frontend --delete
# Then in the AWS console:
# 1. CloudFront → Create distribution → origin = S3 bucket
# 2. Default root object: index.html
# 3. SPA routing fix: add a custom error response — 403/404 → return /index.html with HTTP 200
# 4. Copy the CloudFront domain (xxxxxxxxx.cloudfront.net) — that's your live URL
```

Update `.env.local` keys (`VITE_*`) before building if they differ from local —
the values get baked into `dist/` at build time.

### Step 2 — agent worker (ECR + ECS Fargate)

```bash
cd agent

# Authenticate Docker to your ECR
aws ecr get-login-password --region us-west-2 | \
    docker login --username AWS --password-stdin <acct>.dkr.ecr.us-west-2.amazonaws.com

# Build + push (note --platform for Apple Silicon → Linux target)
aws ecr create-repository --repository-name recall-agent --region us-west-2
docker buildx build --platform linux/amd64 -t recall-agent:latest .
docker tag recall-agent:latest <acct>.dkr.ecr.us-west-2.amazonaws.com/recall-agent:latest
docker push <acct>.dkr.ecr.us-west-2.amazonaws.com/recall-agent:latest
```

Then create the ECS service (console flow):

1. **ECS → Clusters → Create** (Fargate, no EC2)
2. **Task definition**: image = your ECR URI, CPU 0.5 vCPU / 1 GB memory is enough for one agent
3. **Environment variables** (paste from `agent/.env`):
   - `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
   - `RECALL_LLM_MODEL=openai/gpt-4o`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (mark as secret)
   - `MOSS_PROJECT_ID`, `MOSS_PROJECT_KEY`
   - `MOSS_KB_AVA=recall-ava`, `MOSS_KB_SAM=recall-sam`
   - `ZENDESK_SUBDOMAIN`, `ZENDESK_EMAIL`, `ZENDESK_API_TOKEN`
   - `UNSILOED_API_KEY`
4. **Networking**: public subnet, security group that allows ALL OUTBOUND (the agent only initiates outbound connections to LiveKit Cloud, Moss, Supabase, Zendesk, Anam). No inbound rules needed.
5. **Service → Create**, desired count = 1, no load balancer (no public ingress).
6. Logs land in CloudWatch — search for `[recall-agent]` to see persona dispatch + tool calls.

That's it. The agent long-polls LiveKit Cloud; every call dispatches a fresh
subprocess inside the task. Scale by raising desired count.

### Quick alternative: App Runner (one form, no networking config)

If ECS feels heavy, **AWS App Runner** runs the same ECR image with a single
configuration screen, autoscale built in, and no VPC/subnet wiring. ~$25/mo at
idle vs ~$30-50/mo for Fargate.

```bash
aws apprunner create-service \
    --service-name recall-agent \
    --source-configuration '{"ImageRepository":{"ImageIdentifier":"<acct>.dkr.ecr...:latest","ImageRepositoryType":"ECR","ImageConfiguration":{"RuntimeEnvironmentVariables":{...}}}}'
```

### Step 3 — point browser to deployed Edge Function

No change needed if Supabase remains the same project. The browser's
`VITE_SUPABASE_URL` already points at the live Supabase Edge Function;
deploying the frontend to CloudFront doesn't change that.

---

## Env keys (where each one lives)

| Key | Lives in | Layer |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `.env.local` | Browser (public) |
| `VITE_LIVEKIT_URL` | `.env.local` | Browser (public) |
| `VITE_ANAM_PERSONA_AVA`, `VITE_ANAM_PERSONA_SAM` | `.env.local` | Browser (public) |
| `ANAM_API_KEY`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Supabase secrets | Edge Function (server-only) |
| `LIVEKIT_*`, `MOSS_*`, `SUPABASE_*`, `ZENDESK_*`, `UNSILOED_API_KEY`, `RECALL_LLM_MODEL` | `agent/.env` (local) → ECS task env (prod) | Agent (server-only) |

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
