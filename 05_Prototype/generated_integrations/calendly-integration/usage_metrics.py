"""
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
