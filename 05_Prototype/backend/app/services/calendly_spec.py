"""
Verified specification snapshot of Calendly API v2 based on official
https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer documentation.

CRITICAL PRODUCT INTEGRITY RULE:
- Do NOT invent or hallucinate endpoints.
- Calendly API v2 does NOT provide a dedicated usage analytics endpoint.
- Usage metrics are explicitly split into:
  (a) Derivable metrics (calculated from /scheduled_events, /event_types, /organization_memberships)
  (b) Unavailable metrics (e.g., page views, conversion funnel, seat idle-time without Enterprise Activity Log).
"""

CALENDLY_API_SPEC = {
    "provider": "Calendly",
    "api_version": "v2",
    "base_url": "https://api.calendly.com",
    "documentation_url": "https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer",
    "authentication": {
        "methods": [
            {
                "type": "Personal Access Token (PAT)",
                "header": "Authorization: Bearer <PERSONAL_ACCESS_TOKEN>",
                "use_case": "Internal tools, single-organization SaaS ops sync, rapid sandbox testing.",
                "token_expiry": "Does not auto-expire unless revoked by user.",
            },
            {
                "type": "OAuth 2.1 (Authorization Code + Refresh Token)",
                "authorization_url": "https://auth.calendly.com/oauth/authorize",
                "token_url": "https://auth.calendly.com/oauth/token",
                "header": "Authorization: Bearer <OAUTH_ACCESS_TOKEN>",
                "access_token_ttl_seconds": 7200,
                "refresh_token_behavior": "Single-use rotation; valid until consumed.",
                "oauth_rate_limit": "Max 8 OAuth token requests per user per 1 minute.",
                "use_case": "Multi-tenant production SaaS integrations.",
            },
        ],
        "recommended_for_mvp": "Personal Access Token (PAT) for single-tenant setup; OAuth 2.1 supported in auth module.",
    },
    "pagination": {
        "type": "Cursor-based (keyset)",
        "query_params": {
            "count": "Integer 1..100 (default 20; up to 1000 on /activity_log_entries)",
            "page_token": "Opaque cursor token returned from previous response",
        },
        "response_fields": [
            "pagination.count",
            "pagination.next_page",
            "pagination.previous_page",
            "pagination.next_page_token",
            "pagination.previous_page_token",
        ],
    },
    "rate_limits": {
        "paid_plans": "500 requests per user per minute",
        "free_plan": "50 requests per user per minute",
        "oauth_token_endpoint": "8 requests per user per minute",
        "headers": [
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "X-RateLimit-Reset",
            "Retry-After (on specific endpoints during 429; takes precedence over X-RateLimit-Reset)",
        ],
        "http_status": 429,
    },
    "endpoints": [
        {
            "id": "get_current_user",
            "method": "GET",
            "path": "/users/me",
            "resource_category": "Users",
            "scope": "users:read",
            "plan_requirement": "All Plans",
            "description": "Retrieve authenticated user profile, user URI, and current_organization URI (required anchor for org queries).",
            "query_params": [],
            "response_key_fields": ["resource.uri", "resource.name", "resource.email", "resource.scheduling_url", "resource.current_organization"],
        },
        {
            "id": "get_user",
            "method": "GET",
            "path": "/users/{uuid}",
            "resource_category": "Users",
            "scope": "users:read",
            "plan_requirement": "All Plans",
            "description": "Retrieve detailed profile metadata for a specific Calendly user UUID.",
            "query_params": [],
            "response_key_fields": ["resource.uri", "resource.name", "resource.email", "resource.timezone", "resource.current_organization"],
        },
        {
            "id": "list_organization_memberships",
            "method": "GET",
            "path": "/organization_memberships",
            "resource_category": "Organizations",
            "scope": "organizations:read",
            "plan_requirement": "All Plans (Org admin for full roster)",
            "description": "List members belonging to an organization, including role (owner, admin, user) and user URI.",
            "query_params": ["organization (URI)", "user (URI)", "email", "role", "count", "page_token"],
            "response_key_fields": ["collection[].uri", "collection[].role", "collection[].user.name", "collection[].user.email", "pagination"],
        },
        {
            "id": "get_organization",
            "method": "GET",
            "path": "/organizations/{uuid}",
            "resource_category": "Organizations",
            "scope": "organizations:read",
            "plan_requirement": "All Plans",
            "description": "Retrieve organization metadata including plan tier and stage.",
            "query_params": [],
            "response_key_fields": ["resource.uri", "resource.plan", "resource.stage", "resource.created_at"],
        },
        {
            "id": "list_scheduled_events",
            "method": "GET",
            "path": "/scheduled_events",
            "resource_category": "Events",
            "scope": "scheduled_events:read",
            "plan_requirement": "All Plans (Admin/Owner for org-wide scope)",
            "description": "List booked meetings across a user or organization with active/canceled filtering.",
            "query_params": ["organization (URI)", "user (URI)", "status (active|canceled)", "min_start_time", "max_start_time", "invitee_email", "count", "page_token"],
            "response_key_fields": ["collection[].uri", "collection[].name", "collection[].status", "collection[].start_time", "collection[].end_time", "collection[].event_memberships", "pagination"],
        },
        {
            "id": "list_event_invitees",
            "method": "GET",
            "path": "/scheduled_events/{event_uuid}/invitees",
            "resource_category": "Events",
            "scope": "scheduled_events:read",
            "plan_requirement": "All Plans",
            "description": "List invitees and attendance/cancellation status for a specific scheduled event.",
            "query_params": ["status (active|canceled)", "email", "count", "page_token"],
            "response_key_fields": ["collection[].uri", "collection[].email", "collection[].name", "collection[].status", "pagination"],
        },
        {
            "id": "list_event_types",
            "method": "GET",
            "path": "/event_types",
            "resource_category": "Event Types",
            "scope": "event_types:read",
            "plan_requirement": "All Plans",
            "description": "List configured booking event types for a user or organization.",
            "query_params": ["organization (URI)", "user (URI)", "active (true|false)", "count", "page_token"],
            "response_key_fields": ["collection[].uri", "collection[].name", "collection[].active", "collection[].duration", "collection[].scheduling_url", "pagination"],
        },
        {
            "id": "list_activity_log_entries",
            "method": "GET",
            "path": "/activity_log_entries",
            "resource_category": "Activities",
            "scope": "activity_log:read (or organization:read)",
            "plan_requirement": "Enterprise Plan Only",
            "description": "Retrieve organization audit & activity log entries for security and compliance tracking.",
            "query_params": ["organization (URI, required)", "min_time", "max_time", "namespace", "action", "count (1..1000)", "page_token"],
            "response_key_fields": ["collection[].uri", "collection[].action", "collection[].namespace", "collection[].actor", "collection[].occurred_at", "pagination", "total_count"],
        },
    ],
    "usage_metrics_assessment": {
        "has_dedicated_analytics_endpoint": False,
        "explanation": (
            "Calendly API v2 does NOT expose a dedicated usage analytics or telemetry endpoint. "
            "Instead, CloudEagle derives SaaS license utilization metrics by aggregating data across "
            "/organization_memberships, /scheduled_events, and /event_types."
        ),
        "derivable_metrics": [
            "Licensed Seat Count & Role Breakdown (from GET /organization_memberships)",
            "Active vs. Inactive Scheduling Users (cross-referencing organization members against /scheduled_events event_memberships)",
            "Total Scheduled vs. Canceled Meetings per Period (from GET /scheduled_events)",
            "Active Event Types per User (from GET /event_types)",
            "Admin/Login & Config Activity Frequency (from GET /activity_log_entries on Enterprise plans)",
        ],
        "unavailable_metrics": [
            "Booking page views / conversion funnel rates (not exposed by Calendly API v2)",
            "Browser session duration / UI click telemetry (not exposed by Calendly API v2)",
            "Seat login timestamps on non-Enterprise plans (requires Enterprise /activity_log_entries)",
        ],
    },
    "permission_explanations": [
        {
            "scope": "users:read",
            "plain_english": "Read basic user profile details (name, email, timezone, and organization link).",
            "risk_level": "Low",
            "data_accessed": "User name, email address, scheduling URL, organization URI.",
        },
        {
            "scope": "organizations:read",
            "plain_english": "View your company's Calendly member roster and user roles to identify licensed seats.",
            "risk_level": "Low",
            "data_accessed": "Member list, roles (owner/admin/user), organization plan tier.",
        },
        {
            "scope": "scheduled_events:read",
            "plain_english": "Read scheduled meeting counts, timestamps, status (active/canceled), and host assignments.",
            "risk_level": "Medium (contains meeting metadata & invitee emails if invitees endpoint enabled)",
            "data_accessed": "Event titles, start/end times, active/canceled status, host user URIs.",
        },
        {
            "scope": "event_types:read",
            "plain_english": "List configured booking templates/links to measure active feature adoption.",
            "risk_level": "Low",
            "data_accessed": "Event type names, duration, active flag.",
        },
        {
            "scope": "activity_log:read",
            "plain_english": "Read Enterprise organization audit log events for compliance and seat activity verification.",
            "risk_level": "Medium (Enterprise plan required; returns 403 on Standard/Teams plans)",
            "data_accessed": "Actor, action type, namespace, timestamp.",
        },
    ],
}
