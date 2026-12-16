"""Configuration management for the Calendly API v2 integration."""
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
