"""Automated sandbox test suite for generated Calendly API v2 integration."""
import json
import httpx
import pytest

from authentication import CalendlyAuthenticator
from client import CalendlyClient
from config import CalendlyConfig
from error_handler import IntegrationAPIError
from events import list_activity_log_entries, list_event_types, list_scheduled_events
from usage_metrics import compute_derived_usage_metrics
from users import get_current_user, list_organization_users


def make_mock_transport():
    state = {"rate_limit_hits": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        auth = request.headers.get("Authorization", "")
        if auth != "Bearer test_valid_pat_token":
            return httpx.Response(401, json={"title": "Unauthenticated", "message": "Invalid token"})

        path = request.url.path
        headers = {"X-RateLimit-Limit": "500", "X-RateLimit-Remaining": "498", "X-RateLimit-Reset": "42"}

        if path == "/users/me":
            return httpx.Response(
                200,
                headers=headers,
                json={
                    "resource": {
                        "uri": "https://api.calendly.com/users/usr_1",
                        "name": "Alex Rivera",
                        "email": "alex@acme-corp.io",
                        "current_organization": "https://api.calendly.com/organizations/org_1",
                    }
                },
            )

        if path == "/organization_memberships":
            page_token = request.url.params.get("page_token")
            if not page_token:
                return httpx.Response(
                    200,
                    headers=headers,
                    json={
                        "collection": [
                            {
                                "uri": "https://api.calendly.com/organization_memberships/mem_1",
                                "role": "owner",
                                "user": {"uri": "https://api.calendly.com/users/usr_1", "name": "Alex Rivera", "email": "alex@acme-corp.io"},
                            },
                            {
                                "uri": "https://api.calendly.com/organization_memberships/mem_2",
                                "role": "user",
                                "user": {"uri": "https://api.calendly.com/users/usr_2", "name": "Priya Nair", "email": "priya@acme-corp.io"},
                            },
                        ],
                        "pagination": {"count": 2, "next_page_token": "cursor_page_2"},
                    },
                )
            return httpx.Response(
                200,
                headers=headers,
                json={
                    "collection": [
                        {
                            "uri": "https://api.calendly.com/organization_memberships/mem_3",
                            "role": "user",
                            "user": {"uri": "https://api.calendly.com/users/usr_3", "name": "Jordan Lee", "email": "jordan@acme-corp.io"},
                        }
                    ],
                    "pagination": {"count": 1, "next_page_token": None},
                },
            )

        if path == "/scheduled_events":
            # Simulate transient HTTP 429 on first call to verify Retry-After handling
            if state["rate_limit_hits"] == 0:
                state["rate_limit_hits"] += 1
                return httpx.Response(
                    429,
                    headers={"Retry-After": "0.01", "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "60"},
                    json={"title": "Too Many Requests"},
                )
            return httpx.Response(
                200,
                headers=headers,
                json={
                    "collection": [
                        {
                            "uri": "https://api.calendly.com/scheduled_events/evt_1",
                            "name": "Enterprise Security Review",
                            "status": "active",
                            "start_time": "2026-12-16T15:00:00Z",
                            "event_memberships": [{"user": "https://api.calendly.com/users/usr_1"}],
                        },
                        {
                            "uri": "https://api.calendly.com/scheduled_events/evt_2",
                            "name": "Q4 Renewal Sync",
                            "status": "canceled",
                            "start_time": "2026-12-17T11:00:00Z",
                            "event_memberships": [{"user": "https://api.calendly.com/users/usr_2"}],
                        },
                    ],
                    "pagination": {"count": 2, "next_page_token": None},
                },
            )

        if path == "/event_types":
            return httpx.Response(
                200,
                headers=headers,
                json={
                    "collection": [
                        {"uri": "https://api.calendly.com/event_types/et_1", "name": "30 Min Discovery", "active": True},
                        {"uri": "https://api.calendly.com/event_types/et_2", "name": "60 Min Onboarding", "active": False},
                    ],
                    "pagination": {"count": 2, "next_page_token": None},
                },
            )

        if path == "/activity_log_entries":
            return httpx.Response(
                403,
                headers=headers,
                json={"title": "Permission Denied", "message": "Requires Enterprise plan"},
            )

        return httpx.Response(404, json={"title": "Not Found"})

    return httpx.MockTransport(handler)


def build_test_client(token: str = "test_valid_pat_token") -> CalendlyClient:
    cfg = CalendlyConfig(access_token=token, max_retries=2)
    auth = CalendlyAuthenticator(access_token=token, auth_mode="pat")
    return CalendlyClient(cfg, auth, transport=make_mock_transport(), sleeper=lambda _: None)


def test_authentication_and_connectivity():
    client = build_test_client()
    me = get_current_user(client)
    assert me["email"] == "alex@acme-corp.io"
    assert me["current_organization"].endswith("/org_1")


def test_invalid_token_error_handling():
    client = build_test_client(token="invalid_secret_xyz")
    with pytest.raises(IntegrationAPIError) as exc:
        get_current_user(client)
    assert exc.value.status_code == 401


def test_cursor_pagination_and_users():
    client = build_test_client()
    members = list_organization_users(client, "https://api.calendly.com/organizations/org_1", count=2)
    assert len(members) == 3
    assert [m["email"] for m in members] == ["alex@acme-corp.io", "priya@acme-corp.io", "jordan@acme-corp.io"]


def test_scheduled_events_with_429_rate_limit_recovery():
    client = build_test_client()
    events = list_scheduled_events(client, "https://api.calendly.com/organizations/org_1")
    assert len(events) == 2
    assert client.requests_made == 2  # 1st hit 429, 2nd succeeded


def test_derived_usage_metrics_and_enterprise_activity_graceful_fallback():
    client = build_test_client()
    org_uri = "https://api.calendly.com/organizations/org_1"
    members = list_organization_users(client, org_uri)
    events = list_scheduled_events(client, org_uri)
    event_types = list_event_types(client, org_uri)
    derived = compute_derived_usage_metrics(members, events, event_types)

    assert derived["has_native_analytics_endpoint"] is False
    assert derived["metrics"]["total_licensed_seats"] == 3
    assert derived["metrics"]["active_scheduling_seats"] == 2
    assert derived["metrics"]["seat_utilization_pct"] == 66.7

    activity = list_activity_log_entries(client, org_uri)
    assert activity["available"] is False
    assert "Enterprise" in activity["note"]

    # Verify token never leaked into structured logs
    dumped_logs = json.dumps(client.logger.records)
    assert "test_valid_pat_token" not in dumped_logs
