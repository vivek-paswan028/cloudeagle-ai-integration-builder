"""Core HTTP client for Calendly API v2 with rate-limit telemetry & retries."""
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
