"""User and Organization Membership retrieval for Calendly API v2."""
from typing import Any, Dict, List
from client import CalendlyClient
from pagination import paginate_collection


def get_current_user(client: CalendlyClient) -> Dict[str, Any]:
    """Calls GET /users/me to obtain user URI and current_organization URI."""
    payload = client.get("/users/me")
    return payload.get("resource", {})


def get_organization_details(client: CalendlyClient, organization_uri: str) -> Dict[str, Any]:
    """Calls GET /organizations/{uuid} using organization UUID extracted from URI."""
    org_uuid = organization_uri.rstrip("/").split("/")[-1]
    payload = client.get(f"/organizations/{org_uuid}")
    return payload.get("resource", {})


def list_organization_users(
    client: CalendlyClient,
    organization_uri: str,
    count: int = 20,
) -> List[Dict[str, Any]]:
    """
    Calls GET /organization_memberships with cursor pagination to retrieve
    all users, emails, roles, and membership URIs in an organization.
    """
    def fetch_page(page_token, page_count):
        params: Dict[str, Any] = {"organization": organization_uri, "count": page_count}
        if page_token:
            params["page_token"] = page_token
        return client.get("/organization_memberships", params=params)

    members = list(paginate_collection(fetch_page, count=count))
    normalized: List[Dict[str, Any]] = []
    for m in members:
        user_obj = m.get("user") or {}
        normalized.append(
            {
                "membership_uri": m.get("uri"),
                "role": m.get("role"),
                "user_uri": user_obj.get("uri"),
                "name": user_obj.get("name"),
                "email": user_obj.get("email"),
                "updated_at": m.get("updated_at"),
            }
        )
    return normalized
