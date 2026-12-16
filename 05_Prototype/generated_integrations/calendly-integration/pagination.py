"""Cursor-based keyset pagination helper for Calendly API v2 list endpoints."""
from typing import Any, Callable, Dict, Iterator, Optional


def paginate_collection(
    fetch_page: Callable[[Optional[str], int], Dict[str, Any]],
    count: int = 20,
    max_pages: int = 50,
) -> Iterator[Dict[str, Any]]:
    """
    Iterates through Calendly collection responses using `page_token`
    and `pagination.next_page_token` (cursor-based pagination, not offset/limit).
    """
    page_token: Optional[str] = None
    pages_fetched = 0

    while pages_fetched < max_pages:
        payload = fetch_page(page_token, count)
        for item in payload.get("collection", []):
            yield item

        pages_fetched += 1
        pagination = payload.get("pagination") or {}
        next_token = pagination.get("next_page_token")
        if not next_token:
            break
        page_token = next_token
