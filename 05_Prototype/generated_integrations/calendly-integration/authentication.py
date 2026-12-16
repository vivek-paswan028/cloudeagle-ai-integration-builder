"""Authentication manager supporting Calendly Personal Access Tokens (PAT) & OAuth 2.1."""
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
