# Recall agent worker

Python LiveKit Agents worker that does STT + LLM + Moss retrieval for the
Recall personas (Ava / Jordan / Sam). It does **not** do TTS — text chunks are
streamed back to the browser over the LiveKit data channel, and the browser-
side `@anam-ai/js-sdk` handles TTS + avatar lip-sync.

## Layout

| File | What it does |
| --- | --- |
| `main.py` | LiveKit Agents entrypoint. Picks persona by room name prefix. |
| `moss_tools.py` | `search_knowledge_base` + `search_conversation` tools. |
| `build_index.py` | One-shot CLI to seed a Moss cloud index per persona. |
| `Dockerfile` | Production image. `python main.py start` long-polls LiveKit. |

## Local dev

```bash
cd agent
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in keys
python main.py dev      # opens a LiveKit dev session
```

## Seeding the knowledge base

```bash
python build_index.py --persona ava   ../seed-docs/ava/
python build_index.py --persona jordan ../seed-docs/jordan/
python build_index.py --persona sam   ../seed-docs/sam/
```

Each run prints `Indexed N docs into Moss index id: <id>`. Paste each id into
`agent/.env` as `MOSS_KB_AVA` / `MOSS_KB_JORDAN` / `MOSS_KB_SAM`.

## Production

The agent is a long-running process — host on Fly.io, Render, or Railway. Set
the env vars from `.env.example` in your hosting provider's secret store.
LiveKit Cloud will dispatch rooms to whichever worker(s) are connected.
