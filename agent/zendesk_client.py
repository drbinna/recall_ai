"""Zendesk REST API client for Sam (Recall's support persona).

Auth: API token via Basic auth `<admin_email>/token:<token>`.
Docs: https://developer.zendesk.com/api-reference/ticketing/introduction/

All functions raise httpx.HTTPStatusError on non-2xx.
"""
from __future__ import annotations

import os
from typing import Any, Optional

import httpx


def _base_url() -> str:
    subdomain = os.environ["ZENDESK_SUBDOMAIN"]
    return f"https://{subdomain}.zendesk.com/api/v2"


def _auth() -> tuple[str, str]:
    email = os.environ["ZENDESK_EMAIL"]
    token = os.environ["ZENDESK_API_TOKEN"]
    return (f"{email}/token", token)


def _client() -> httpx.Client:
    return httpx.Client(base_url=_base_url(), auth=_auth(), timeout=20.0)


# ----------------------------------------------------------------------------
# Search
# ----------------------------------------------------------------------------
def search_tickets(query: str, limit: int = 5) -> list[dict]:
    """Zendesk's search API. `query` follows their query language:
      - 'type:ticket priya@brightlane.com'
      - 'type:ticket status<solved subject:firmware'
      - 'type:ticket requester:priya@brightlane.com'
    Returns the most-recently-updated matches."""
    with _client() as c:
        r = c.get(
            "/search.json",
            params={
                "query": f"type:ticket {query}",
                "sort_by": "updated_at",
                "sort_order": "desc",
            },
        )
        r.raise_for_status()
        return (r.json().get("results") or [])[:limit]


# ----------------------------------------------------------------------------
# Ticket detail (with comments)
# ----------------------------------------------------------------------------
def get_ticket_details(ticket_id: int) -> dict:
    """Returns the ticket + its full comment thread (public + internal)."""
    with _client() as c:
        t = c.get(f"/tickets/{ticket_id}.json").raise_for_status()
        comments = c.get(f"/tickets/{ticket_id}/comments.json").raise_for_status()
        return {
            "ticket": t.json().get("ticket", {}),
            "comments": comments.json().get("comments", []),
        }


# ----------------------------------------------------------------------------
# Add internal note (private comment)
# ----------------------------------------------------------------------------
def add_internal_note(ticket_id: int, body: str, author: str = "Sam (Recall AI)") -> dict:
    """Adds a private comment. Internal notes are visible only to agents,
    never the requester. We tag the author so the timeline shows it came
    from the AI."""
    with _client() as c:
        r = c.put(
            f"/tickets/{ticket_id}.json",
            json={
                "ticket": {
                    "comment": {
                        "body": f"[Sam · Recall AI] {body}",
                        "public": False,
                    }
                }
            },
        )
        r.raise_for_status()
        return r.json().get("ticket", {})


# ----------------------------------------------------------------------------
# Escalate (reassign group + add note)
# ----------------------------------------------------------------------------
def escalate_ticket(
    ticket_id: int,
    *,
    group_id: Optional[int] = None,
    assignee_id: Optional[int] = None,
    reason: str = "",
    priority: Optional[str] = None,
) -> dict:
    """Atomic re-route. Pass either group_id (team queue) or assignee_id
    (specific person). `reason` is appended as an internal note so the
    receiving human walks in with context. `priority` is one of:
      'low', 'normal', 'high', 'urgent'."""
    update: dict[str, Any] = {}
    if group_id is not None:    update["group_id"] = group_id
    if assignee_id is not None: update["assignee_id"] = assignee_id
    if priority:                update["priority"] = priority
    if reason:
        update["comment"] = {
            "body": f"[Sam · Recall AI] Escalating — {reason}",
            "public": False,
        }
    with _client() as c:
        r = c.put(f"/tickets/{ticket_id}.json", json={"ticket": update})
        r.raise_for_status()
        return r.json().get("ticket", {})


# ----------------------------------------------------------------------------
# Catalog helpers (used by Sam to look up which team/person to escalate to)
# ----------------------------------------------------------------------------
def list_groups() -> list[dict]:
    """All groups (team queues) the routing tool can target."""
    with _client() as c:
        r = c.get("/groups.json").raise_for_status()
        return r.json().get("groups", [])


def list_users(role: str = "agent") -> list[dict]:
    """Specific people Sam can assign to. role: 'agent' | 'admin' | 'end-user'."""
    with _client() as c:
        r = c.get("/users.json", params={"role[]": role}).raise_for_status()
        return r.json().get("users", [])
