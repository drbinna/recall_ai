"""Backfill existing Supabase leads into the Moss `recall-leads` index.

Run once after the cleanup SQL has merged duplicates. Creates the Moss index
if it doesn't exist, or replaces it. The index is what find_existing_lead
queries against on every new conversation.

Usage:
  docker compose run --rm agent python backfill_leads_to_moss.py
"""
from __future__ import annotations

import asyncio
import os

from dotenv import load_dotenv
from moss import DocumentInfo, MossClient  # type: ignore[import-not-found]
from supabase import create_client  # type: ignore[import-not-found]

load_dotenv()

LEADS_INDEX = "recall-leads"


def _lead_doc_text(row: dict) -> str:
    parts = []
    if row.get("name"):    parts.append(f"Name: {row['name']}")
    if row.get("title"):   parts.append(f"Title: {row['title']}")
    if row.get("company"): parts.append(f"Company: {row['company']}")
    if row.get("email"):   parts.append(f"Email: {row['email']}")
    return " | ".join(parts) if parts else "(unknown)"


async def main():
    sb = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
    moss = MossClient(os.environ["MOSS_PROJECT_ID"], os.environ["MOSS_PROJECT_KEY"])

    res = (
        sb.table("leads")
        .select("id, name, company, email, title, status")
        .or_("name.not.is.null,company.not.is.null,email.not.is.null")
        .execute()
    )
    rows = res.data or []
    print(f"Found {len(rows)} non-empty leads to index.")
    if not rows:
        return

    docs = [
        DocumentInfo(
            id=r["id"],
            text=_lead_doc_text(r),
            metadata={"lead_id": r["id"], "status": r.get("status") or "new"},
        )
        for r in rows
    ]

    # Try to delete the index first (idempotent rebuild). Ignore if it doesn't exist.
    try:
        await moss.delete_index(LEADS_INDEX)
        print(f"Deleted existing '{LEADS_INDEX}' index.")
    except Exception as e:  # noqa: BLE001
        print(f"(no existing index to delete: {e})")

    print(f"Creating '{LEADS_INDEX}' with {len(docs)} docs (model: moss-minilm)…")
    await moss.create_index(LEADS_INDEX, docs, "moss-minilm")
    await moss.load_index(LEADS_INDEX)
    print(f"✓ Index '{LEADS_INDEX}' ready.")


if __name__ == "__main__":
    asyncio.run(main())
