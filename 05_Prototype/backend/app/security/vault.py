import base64
import hashlib
import os
import re
from cryptography.fernet import Fernet

from app.config import settings


def _get_fernet() -> Fernet:
    """
    Returns a Fernet instance backed by VAULT_ENCRYPTION_KEY or a deterministic
    process-local ephemeral key derived for local MVP development.
    """
    raw_key = settings.vault_encryption_key.strip()
    if raw_key:
        try:
            return Fernet(raw_key.encode("utf-8"))
        except Exception:
            digest = hashlib.sha256(raw_key.encode("utf-8")).digest()
            return Fernet(base64.urlsafe_b64encode(digest))

    # Local dev fallback key (never hardcoded production secret)
    dev_seed = os.environ.get("CLOUDEAGLE_DEV_VAULT_SEED", "cloudeagle-local-dev-vault")
    digest = hashlib.sha256(dev_seed.encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_secret(plaintext: str) -> str:
    return _get_fernet().encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_secret(ciphertext: str) -> str:
    return _get_fernet().decrypt(ciphertext.encode("utf-8")).decode("utf-8")


def mask_secret(secret: str) -> str:
    cleaned = secret.strip()
    if len(cleaned) <= 8:
        return "*" * len(cleaned)
    return f"{cleaned[:4]}...{cleaned[-4:]}"


_TOKEN_PATTERNS = [
    re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE),
    re.compile(r"(eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})"),
    re.compile(r"(sk-[A-Za-z0-9\-_]{16,})"),
    re.compile(r"(pat_[A-Za-z0-9\-_]{10,})"),
]


def mask_secrets_in_text(text: str) -> str:
    masked = text
    for idx, pattern in enumerate(_TOKEN_PATTERNS):
        if idx == 0:
            masked = pattern.sub(r"\1***REDACTED***", masked)
        else:
            masked = pattern.sub("***REDACTED_TOKEN***", masked)
    return masked
