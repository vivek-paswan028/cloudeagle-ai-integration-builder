"""Scheduled Events, Event Types, and Enterprise Activity Log retrieval."""
from typing import Any, Dict, List, Optional
from client import CalendlyClient
from error_handler import InsufficientScopeError
from pagination import paginate_collection


def list_scheduled_events(
    client: CalendlyClient,
    organization_uri: str,
    status: Optional[str] = None,
    count: int = 20,
) -> List[Dict[str, Any]]:
    """Calls GET /scheduled_events with cursor pagination."""
    def fetch_page(page_token, page_count):
        params: Dict[str, Any] = {"organization": organization_uri, "count": page_count}
        if status:
            params["status"] = status
        if page_token:
            params["page_token"] = page_token
        return client.get("/scheduled_events", params=params)

    return list(paginate_collection(fetch_page, count=count))


def list_event_types(
    client: CalendlyClient,
    organization_uri: str,
    count: int = 20,
) -> List[Dict[str, Any]]:
    """Calls GET /event_types with cursor pagination."""
    def fetch_page(page_token, page_count):
        params: Dict[str, Any] = {"organization": organization_uri, "count": page_count}
        if page_token:
            params["page_token"] = page_token
        return client.get("/event_types", params=params)

    return list(paginate_collection(fetch_page, count=count))


def list_activity_log_entries(
    client: CalendlyClient,
    organization_uri: str,
    count: int = 50,
) -> Dict[str, Any]:
    """
    Calls GET /activity_log_entries (Enterprise Plan Only).
    Gracefully reports plan limitation if Calendly returns 403 Insufficient Scope.
    """
    try:
        def fetch_page(page_token, page_count):
            params: Dict[str, Any] = {"organization": organization_uri, "count": page_count}
            if page_token:
                params["page_token"] = page_token
            return client.get("/activity_log_entries", params=params)

        entries = list(paginate_collection(fetch_page, count=count))
        return {"available": True, "entries": entries, "note": "Enterprise activity log retrieved."}
    except InsufficientScopeError as exc:
        return {
            "available": False,
            "entries": [],
            "note": f"Activity log requires Calendly Enterprise plan ({exc.message})",
        }
