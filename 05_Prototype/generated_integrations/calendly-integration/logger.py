"""Structured JSON logger with automatic credential masking."""
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict

_BEARER_RE = re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)
_SECRET_KEYS = {"authorization", "access_token", "refresh_token", "client_secret", "token"}


def redact_sensitive(value: Any) -> Any:
    if isinstance(value, str):
        return _BEARER_RE.sub(r"\1***REDACTED***", value)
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
