"""Seed a Moss cloud index with documents the personas can retrieve.

Usage (run inside the Docker container, since Moss has no Intel-Mac wheel):
  docker compose run --rm agent python build_index.py --persona ava /seed-docs/ava

The index NAME is what you put in agent/.env as MOSS_KB_AVA — Moss uses string
names (not UUIDs). Default name pattern: `recall-<persona>`.

Seed docs can be .md / .txt / .html. Each file becomes one DocumentInfo. Path
fragments under `customers/` are treated as lead-scoped (filename = lead key).
"""
from __future__ import annotations

import argparse
import asyncio
import os
import sys
import uuid
from pathlib import Path

from dotenv import load_dotenv
from moss import DocumentInfo, MossClient  # type: ignore[import-not-found]

load_dotenv()


def iter_docs(root: Path):
    for path in root.rglob("*"):
        if path.suffix.lower() in {".md", ".txt", ".html"} and path.is_file():
            yield path


def metadata_for(path: Path, root: Path) -> dict:
    """customers/<lead-key>.md → {lead_id: <lead-key>}, everything else → 'shared'.
    Moss metadata values must be strings — we use the sentinel "shared" rather
    than None so the filter syntax stays trivial."""
    rel = path.relative_to(root)
    parts = rel.parts
    domain = parts[0] if parts else "misc"
    if len(parts) >= 2 and parts[0] == "customers":
        return {"lead_id": path.stem, "kind": "customer_brief", "source": str(rel)}
    return {"lead_id": "shared", "kind": domain, "source": str(rel)}


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--persona", required=True, choices=["ava", "jordan", "sam"])
    parser.add_argument("--name", default=None, help="override index name (default: recall-<persona>)")
    parser.add_argument("--model", default="moss-minilm", help="Moss embedding model id")
    parser.add_argument("docs_dir", type=Path)
    args = parser.parse_args()

    if not args.docs_dir.is_dir():
        print(f"docs_dir not found: {args.docs_dir}", file=sys.stderr)
        sys.exit(1)

    index_name = args.name or f"recall-{args.persona}"
    client = MossClient(os.environ["MOSS_PROJECT_ID"], os.environ["MOSS_PROJECT_KEY"])

    documents: list[DocumentInfo] = []
    for path in iter_docs(args.docs_dir):
        text = path.read_text(encoding="utf-8", errors="replace")
        meta = metadata_for(path, args.docs_dir)
        documents.append(DocumentInfo(
            id=f"{path.stem}-{uuid.uuid4().hex[:6]}",
            text=text,
            metadata=meta,
        ))

    if not documents:
        print("No seed docs found.", file=sys.stderr)
        sys.exit(1)

    print(f"Creating Moss index '{index_name}' with {len(documents)} docs (model: {args.model})…")
    await client.create_index(index_name, documents, args.model)
    await client.load_index(index_name)
    print(f"✓ Index '{index_name}' ready.")
    print(f"\nPaste into agent/.env:\n  MOSS_KB_{args.persona.upper()}={index_name}")


if __name__ == "__main__":
    asyncio.run(main())
