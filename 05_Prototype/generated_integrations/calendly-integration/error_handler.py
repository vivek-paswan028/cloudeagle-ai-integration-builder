"""Error handling, HTTP 429 rate-limit backoff, and circuit-breaker safeguards."""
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
