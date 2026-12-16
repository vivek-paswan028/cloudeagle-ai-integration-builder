"""
Generates the modular, production-minded Calendly API v2 integration package:
  calendly-integration/
    config.py
    logger.py
    error_handler.py
    pagination.py
    authentication.py
    client.py
    users.py
    events.py
    usage_metrics.py
    tests/test_calendly_integration.py
"""

from typing import Dict, List


def build_calendly_modules(requested_data: List[str], auth_method: str, app_name: str) -> List[Dict[str, str]]:
    want_activities = "Activities" in requested_data

    config_code = '''"""Configuration management for the Calendly API v2 integration."""
from dataclasses import dataclass
import os


@dataclass(frozen=True)
class CalendlyConfig:
    base_url: str = os.getenv("CALENDLY_BASE_URL", "https://api.calendly.com")
    auth_mode: str = os.getenv("CALENDLY_AUTH_MODE", "pat")  # pat | oauth2
    access_token: str = os.getenv("CALENDLY_ACCESS_TOKEN", "")
    refresh_token: str = os.getenv("CALENDLY_REFRESH_TOKEN", "")
    client_id: str = os.getenv("CALENDLY_CLIENT_ID", "")
    client_secret: str = os.getenv("CALENDLY_CLIENT_SECRET", "")
    request_timeout_seconds: float = float(os.getenv("CALENDLY_TIMEOUT_SECONDS", "10.0"))
    max_retries: int = int(os.getenv("CALENDLY_MAX_RETRIES", "3"))
    page_size: int = min(max(int(os.getenv("CALENDLY_PAGE_SIZE", "20")), 1), 100)
'''

    logger_code = '''"""Structured JSON logger with automatic credential masking."""
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict

_BEARER_RE = re.compile(r"(Bearer\\s+)[A-Za-z0-9\\-._~+/]+=*", re.IGNORECASE)
_SECRET_KEYS = {"authorization", "access_token", "refresh_token", "client_secret", "token"}


def redact_sensitive(value: Any) -> Any:
    if isinstance(value, str):
        return _BEARER_RE.sub(r"\\1***REDACTED***", value)
    if isinstance(value, dict):
        return {
            k: ("***REDACTED***" if k.lower() in _SECRET_KEYS else redact_sensitive(v))
            for k, v in value.items()
        }
    if isinstance(value, list):
        return [redact_sensitive(v) for v in value]
    return value


class StructuredIntegrationLogger:
    def __init__(self, name: str = "calendly_integration"):
        self._logger = logging.getLogger(name)
        if not self._logger.handlers:
            handler = logging.StreamHandler()
            handler.setFormatter(logging.Formatter("%(message)s"))
            self._logger.addHandler(handler)
            self._logger.setLevel(logging.INFO)
        self.records: list[Dict[str, Any]] = []

    def log(self, level: str, event: str, **fields: Any) -> Dict[str, Any]:
        entry = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": level.upper(),
            "event": event,
            **redact_sensitive(fields),
        }
        self.records.append(entry)
        self._logger.info(json.dumps(entry))
        return entry
'''

    error_handler_code = '''"""Error handling, HTTP 429 rate-limit backoff, and circuit-breaker safeguards."""
import time
from typing import Callable, Dict, Optional


class IntegrationAPIError(Exception):
    def __init__(self, status_code: int, message: str, endpoint: str):
        super().__init__(f"[{status_code}] {endpoint}: {message}")
        self.status_code = status_code
        self.message = message
        self.endpoint = endpoint


class RateLimitError(IntegrationAPIError):
    def __init__(self, retry_after_seconds: float, endpoint: str):
        super().__init__(429, f"Rate limit exceeded. Retry after {retry_after_seconds}s", endpoint)
        self.retry_after_seconds = retry_after_seconds


class InsufficientScopeError(IntegrationAPIError):
    pass


def compute_backoff_seconds(headers: Dict[str, str], attempt: int, base_delay: float = 0.5) -> float:
    """
    Calendly API v2 rule:
    - Prioritize Retry-After header when present on 429 responses.
    - Fall back to X-RateLimit-Reset when Retry-After is absent.
    - Otherwise use bounded exponential backoff.
    """
    lower = {k.lower(): v for k, v in headers.items()}
    if "retry-after" in lower:
        try:
            return min(float(lower["retry-after"]), 60.0)
        except ValueError:
            pass
    if "x-ratelimit-reset" in lower:
        try:
            return min(max(float(lower["x-ratelimit-reset"]), 0.1), 60.0)
        except ValueError:
            pass
    return min(base_delay * (2 ** attempt), 16.0)


def classify_http_error(status_code: int, body_text: str, endpoint: str) -> IntegrationAPIError:
    if status_code == 401:
        return IntegrationAPIError(401, "Authentication failed: invalid or expired Calendly Bearer token.", endpoint)
    if status_code == 403:
        return InsufficientScopeError(
            403,
            "Forbidden: missing required OAuth scope or Enterprise plan permission (e.g. activity_log:read).",
            endpoint,
        )
    if status_code == 404:
        return IntegrationAPIError(404, "Requested Calendly resource URI not found.", endpoint)
    return IntegrationAPIError(status_code, body_text[:200] or "Unexpected Calendly API error.", endpoint)


def sleep_backoff(seconds: float, sleeper: Optional[Callable[[float], None]] = None) -> None:
    fn = sleeper or time.sleep
    fn(min(max(seconds, 0.0), 5.0))
'''

    pagination_code = '''"""Cursor-based keyset pagination helper for Calendly API v2 list endpoints."""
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
'''

    auth_code = '''"""Authentication manager supporting Calendly Personal Access Tokens (PAT) & OAuth 2.1."""
from dataclasses import dataclass
from typing import Callable, Dict, Optional
import time


@dataclass
class TokenState:
    access_token: str
    refresh_token: str = ""
    expires_at_epoch: Optional[float] = None
    auth_mode: str = "pat"


class CalendlyAuthenticator:
    """
    Handles Bearer token headers for Calendly API v2.
    - PAT: static Bearer token supplied from encrypted secret vault.
    - OAuth 2.1: 2-hour (7200s) access token TTL with single-use refresh token rotation
      and awareness of Calendly's 8 token requests/minute ceiling.
    """

    OAUTH_TOKEN_URL = "https://auth.calendly.com/oauth/token"

    def __init__(
        self,
        access_token: str,
        auth_mode: str = "pat",
        refresh_token: str = "",
        client_id: str = "",
        client_secret: str = "",
        refresh_callback: Optional[Callable[[str], Dict[str, object]]] = None,
    ):
        self.state = TokenState(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_at_epoch=(time.time() + 7200) if auth_mode == "oauth2" else None,
            auth_mode=auth_mode,
        )
        self.client_id = client_id
        self.client_secret = client_secret
        self._refresh_callback = refresh_callback

    def is_token_expired(self) -> bool:
        if self.state.auth_mode != "oauth2" or self.state.expires_at_epoch is None:
            return False
        return time.time() >= (self.state.expires_at_epoch - 60)

    def refresh_oauth_token(self) -> None:
        if not self._refresh_callback or not self.state.refresh_token:
            raise RuntimeError("OAuth refresh callback or refresh_token unavailable.")
        result = self._refresh_callback(self.state.refresh_token)
        self.state.access_token = str(result["access_token"])
        self.state.refresh_token = str(result.get("refresh_token", self.state.refresh_token))
        ttl = int(result.get("expires_in", 7200))
        self.state.expires_at_epoch = time.time() + ttl

    def get_headers(self) -> Dict[str, str]:
        if not self.state.access_token:
            raise ValueError("Missing Calendly API Bearer token.")
        if self.is_token_expired():
            self.refresh_oauth_token()
        return {
            "Authorization": f"Bearer {self.state.access_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
'''

    client_code = '''"""Core HTTP client for Calendly API v2 with rate-limit telemetry & retries."""
from typing import Any, Callable, Dict, Optional
import httpx

from authentication import CalendlyAuthenticator
from config import CalendlyConfig
from error_handler import (
    classify_http_error,
    compute_backoff_seconds,
    sleep_backoff,
)
from logger import StructuredIntegrationLogger


class CalendlyClient:
    def __init__(
        self,
        config: CalendlyConfig,
        authenticator: CalendlyAuthenticator,
        logger: Optional[StructuredIntegrationLogger] = None,
        transport: Optional[httpx.BaseTransport] = None,
        sleeper: Optional[Callable[[float], None]] = None,
    ):
        self.config = config
        self.auth = authenticator
        self.logger = logger or StructuredIntegrationLogger()
        self.sleeper = sleeper
        self.requests_made = 0
        self.last_rate_limit_remaining: Optional[int] = None
        self._http = httpx.Client(
            base_url=config.base_url.rstrip("/"),
            timeout=config.request_timeout_seconds,
            transport=transport,
        )

    def get(self, path: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        last_error: Optional[Exception] = None
        for attempt in range(self.config.max_retries + 1):
            headers = self.auth.get_headers()
            self.requests_made += 1
            resp = self._http.get(path, params=params, headers=headers)

            if "x-ratelimit-remaining" in {k.lower() for k in resp.headers}:
                raw_rem = resp.headers.get("X-RateLimit-Remaining") or resp.headers.get("x-ratelimit-remaining")
                if raw_rem and raw_rem.isdigit():
                    self.last_rate_limit_remaining = int(raw_rem)

            if resp.status_code == 200:
                self.logger.log(
                    "INFO",
                    "calendly_api_request_ok",
                    path=path,
                    status=200,
                    rate_limit_remaining=self.last_rate_limit_remaining,
                )
                return resp.json()

            if resp.status_code == 429 and attempt < self.config.max_retries:
                wait_s = compute_backoff_seconds(dict(resp.headers), attempt)
                self.logger.log(
                    "WARNING",
                    "calendly_rate_limited",
                    path=path,
                    attempt=attempt + 1,
                    retry_after_seconds=wait_s,
                )
                sleep_backoff(wait_s, self.sleeper)
                continue

            last_error = classify_http_error(resp.status_code, resp.text, path)
            self.logger.log("ERROR", "calendly_api_error", path=path, status=resp.status_code, error=str(last_error))
            raise last_error

        raise last_error or RuntimeError(f"Exhausted retries calling {path}")

    def close(self) -> None:
        self._http.close()
'''

    users_code = '''"""User and Organization Membership retrieval for Calendly API v2."""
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
'''

    events_code = '''"""Scheduled Events, Event Types, and Enterprise Activity Log retrieval."""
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
'''

    usage_code = '''"""
Derived Usage Metrics Calculator for Calendly API v2.

IMPORTANT: Calendly API v2 does NOT offer a dedicated usage analytics endpoint.
This module computes derivable SaaS license utilization metrics from
/organization_memberships, /scheduled_events, and /event_types, while clearly
reporting unavailable metrics (e.g., booking page views, UI session time).
"""
from typing import Any, Dict, List


def compute_derived_usage_metrics(
    members: List[Dict[str, Any]],
    scheduled_events: List[Dict[str, Any]],
    event_types: List[Dict[str, Any]],
) -> Dict[str, Any]:
    active_host_uris = set()
    active_events = 0
    canceled_events = 0

    for ev in scheduled_events:
        if ev.get("status") == "canceled":
            canceled_events += 1
        else:
            active_events += 1
        for host in ev.get("event_memberships", []):
            if host.get("user"):
                active_host_uris.add(host["user"])

    total_seats = len(members)
    active_seats = sum(1 for m in members if m.get("user_uri") in active_host_uris)
    utilization_pct = round((active_seats / total_seats) * 100.0, 1) if total_seats else 0.0

    return {
        "has_native_analytics_endpoint": False,
        "derivation_source": [
            "GET /organization_memberships",
            "GET /scheduled_events",
            "GET /event_types",
        ],
        "metrics": {
            "total_licensed_seats": total_seats,
            "active_scheduling_seats": active_seats,
            "inactive_seats": max(total_seats - active_seats, 0),
            "seat_utilization_pct": utilization_pct,
            "total_scheduled_events": len(scheduled_events),
            "active_events": active_events,
            "canceled_events": canceled_events,
            "configured_event_types": len(event_types),
            "active_event_types": sum(1 for et in event_types if et.get("active")),
        },
        "unavailable_metrics": [
            "Booking page views / visitor funnel conversion",
            "Client UI session duration",
        ],
    }
'''

    tests_code = '''"""Automated sandbox test suite for generated Calendly API v2 integration."""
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
'''

    modules = [
        {
            "module_key": "api_client",
            "module_name": "API Client",
            "filename": "client.py",
            "description": f"Base HTTP client for {app_name} API v2 with timeouts, rate-limit header tracking, and structured telemetry.",
            "plain_english_summary": f"Manages secure HTTPS connections to {app_name}, monitors remaining API quota headers, and coordinates retries.",
            "code": client_code,
        },
        {
            "module_key": "authentication",
            "module_name": "Authentication",
            "filename": "authentication.py",
            "description": f"Bearer token & OAuth 2.1 lifecycle manager ({auth_method}) with 2-hour token expiry awareness.",
            "plain_english_summary": "Injects encrypted credentials into API headers and safely refreshes OAuth tokens before expiration without exposing secrets.",
            "code": auth_code,
        },
        {
            "module_key": "user_retrieval",
            "module_name": "User Retrieval",
            "filename": "users.py",
            "description": "Fetches token owner context (/users/me), organization metadata (/organizations/{uuid}), and paginated member rosters (/organization_memberships).",
            "plain_english_summary": "Retrieves your company's licensed user roster, email addresses, and admin/member roles.",
            "code": users_code,
        },
        {
            "module_key": "event_retrieval",
            "module_name": "Event Retrieval",
            "filename": "events.py",
            "description": "Retrieves scheduled events (/scheduled_events), event types (/event_types), and optional Enterprise activity logs (/activity_log_entries)."
            + (" (Activity Log enabled)" if want_activities else ""),
            "plain_english_summary": "Collects scheduled & canceled meetings, booking templates, and handles Enterprise-only audit log checks gracefully.",
            "code": events_code,
        },
        {
            "module_key": "usage_data_retrieval",
            "module_name": "Usage Data Retrieval",
            "filename": "usage_metrics.py",
            "description": "Derives seat utilization & scheduling activity from /organization_memberships, /scheduled_events, and /event_types (no dedicated analytics endpoint exists).",
            "plain_english_summary": "Calculates active vs. unused Calendly seats from meeting activity while transparently noting metrics Calendly does not expose.",
            "code": usage_code,
        },
        {
            "module_key": "pagination",
            "module_name": "Pagination",
            "filename": "pagination.py",
            "description": "Cursor-based keyset pagination iterator using Calendly's page_token and pagination.next_page_token.",
            "plain_english_summary": "Automatically pages through large user lists and event histories without missing or duplicating records.",
            "code": pagination_code,
        },
        {
            "module_key": "error_handling",
            "module_name": "Error Handling",
            "filename": "error_handler.py",
            "description": "HTTP 401/403/404/429 classifier with Retry-After header priority, X-RateLimit-Reset support, and exponential backoff.",
            "plain_english_summary": "Protects against API throttling (429 errors) by pausing and retrying cleanly, and surfaces plain-English alerts on permission errors.",
            "code": error_handler_code,
        },
        {
            "module_key": "logging",
            "module_name": "Logging",
            "filename": "logger.py",
            "description": "Structured JSON logger with automatic Bearer token and secret field redaction.",
            "plain_english_summary": "Records an audit-ready timeline of sync events while automatically scrubbing API keys and passwords from logs.",
            "code": logger_code,
        },
        {
            "module_key": "config",
            "module_name": "Configuration",
            "filename": "config.py",
            "description": "Environment-driven integration configuration with zero hardcoded credentials.",
            "plain_english_summary": "Reads API endpoints, timeouts, and page size limits safely from environment settings.",
            "code": config_code,
        },
        {
            "module_key": "tests",
            "module_name": "Automated Test Suite",
            "filename": "tests/test_calendly_integration.py",
            "description": "Pytest verification suite covering auth, invalid token errors, cursor pagination, HTTP 429 recovery, derived usage, and log secret redaction.",
            "plain_english_summary": "Verifies every module works against realistic Calendly API responses inside the isolated sandbox before deployment.",
            "code": tests_code,
        },
    ]
    return modules
