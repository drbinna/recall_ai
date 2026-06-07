"""Ingest a PDF (local path) into a Moss index via Unsiloed parsing.

Use case: drop a real Northstar pricing deck / runbook / contract PDF into
Sam or Ava's knowledge base without hand-writing markdown. Unsiloed parses
the PDF into chunks; we wrap each chunk as a Moss DocumentInfo and APPEND
to the named index (does NOT delete or recreate).

Usage (run inside Docker container — Moss & Unsiloed deps live there):

  docker compose run --rm -v $(pwd)/pdfs:/pdfs agent \\
      python ingest_pdf_to_moss.py --persona sam /pdfs/runbook.pdf

  docker compose run --rm -v $(pwd)/pdfs:/pdfs agent \\
      python ingest_pdf_to_moss.py --index recall-sam /pdfs/sla.pdf

Auth: UNSILOED_API_KEY env var. Get it from https://www.unsiloed.ai/login
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from moss import DocumentInfo, MossClient  # type: ignore[import-not-found]
from unsiloed_sdk import UnsiloedClient  # type: ignore[import-not-found]

load_dotenv()


def _persona_to_index(persona: str) -> str:
    return f"recall-{persona.lower()}"


def _chunk_id(pdf_name: str, idx: int) -> str:
    """Deterministic id so re-ingesting the same PDF replaces (not duplicates)."""
    h = hashlib.sha1(f"{pdf_name}:{idx}".encode()).hexdigest()[:10]
    return f"pdf-{h}"


def _chunk_text(chunk) -> str:
    """Defensive accessor — chunk shape varies; prefer 'embed', fall back."""
    if isinstance(chunk, dict):
        for key in ("embed", "text", "content"):
            v = chunk.get(key)
            if v:
                return str(v)
    return str(chunk)


def _chunk_metadata(chunk, *, pdf_name: str, idx: int) -> dict:
    """Carry as much Unsiloed-supplied context as we can. Moss metadata
    values must be strings — coerce."""
    meta: dict[str, str] = {
        "lead_id": "shared",            # not lead-scoped; same sentinel as other seed docs
        "kind": "pdf_chunk",
        "source_pdf": pdf_name,
        "chunk_index": str(idx),
    }
    if isinstance(chunk, dict):
        for key in ("page", "page_number", "section", "heading", "type"):
            v = chunk.get(key)
            if v is not None:
                meta[key] = str(v)
    return meta


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf_path", type=Path, help="Local path to the PDF")
    parser.add_argument("--persona", choices=["ava", "sam", "jordan"],
                        help="Shortcut: writes to recall-<persona>")
    parser.add_argument("--index", help="Explicit Moss index name (overrides --persona)")
    args = parser.parse_args()

    if not args.pdf_path.is_file():
        print(f"PDF not found: {args.pdf_path}", file=sys.stderr)
        sys.exit(1)
    if not (args.persona or args.index):
        print("Pass --persona or --index", file=sys.stderr)
        sys.exit(1)

    index_name = args.index or _persona_to_index(args.persona)
    pdf_name = args.pdf_path.name

    moss = MossClient(os.environ["MOSS_PROJECT_ID"], os.environ["MOSS_PROJECT_KEY"])
    unsiloed = UnsiloedClient(api_key=os.environ["UNSILOED_API_KEY"])

    print(f"Parsing {pdf_name} via Unsiloed…")
    with unsiloed as client:
        result = client.parse_and_wait(file=str(args.pdf_path))

    chunks = list(getattr(result, "chunks", []) or [])
    total = len(chunks)
    print(f"  → {total} chunks parsed")
    if not chunks:
        print("Nothing to index.", file=sys.stderr)
        sys.exit(1)

    docs = []
    for i, ch in enumerate(chunks):
        text = _chunk_text(ch).strip()
        if not text:
            continue
        docs.append(DocumentInfo(
            id=_chunk_id(pdf_name, i),
            text=text,
            metadata=_chunk_metadata(ch, pdf_name=pdf_name, idx=i),
        ))

    print(f"Appending {len(docs)} non-empty chunks → Moss index '{index_name}'…")
    await moss.add_docs(index_name, docs)
    # Reload so subsequent queries in the agent process see the new docs.
    try:
        await moss.load_index(index_name)
    except Exception as e:  # noqa: BLE001
        print(f"(load_index after append failed, will retry on first query: {e})")
    print(f"✓ Ingested {pdf_name} into '{index_name}'.")


if __name__ == "__main__":
    asyncio.run(main())
