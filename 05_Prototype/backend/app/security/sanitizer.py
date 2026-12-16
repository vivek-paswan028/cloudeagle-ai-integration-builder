import ipaddress
import re
from typing import Any, Dict, List
from urllib.parse import urlparse
from bs4 import BeautifulSoup, Comment

# Suspicious patterns that may indicate prompt injection embedded in external API docs
INJECTION_PATTERNS = [
    (re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE), "Instruction override attempt"),
    (re.compile(r"system\s*prompt|developer\s*message|jailbreak", re.IGNORECASE), "System prompt extraction attempt"),
    (re.compile(r"(exfiltrate|send|post)\s+.*(secret|token|key|password|env)", re.IGNORECASE), "Credential exfiltration directive"),
    (re.compile(r"\b(os\.system|subprocess\.Popen|eval\(|exec\(|__import__)\b", re.IGNORECASE), "Unsafe code execution directive"),
    (re.compile(r"<\s*script\b|javascript:", re.IGNORECASE), "Embedded script payload"),
]

BLOCKED_HOSTNAMES = {"localhost", "127.0.0.1", "0.0.0.0", "169.254.169.254", "::1"}


def validate_documentation_url(url: str) -> Dict[str, Any]:
    """
    Validates documentation URLs against SSRF vectors (private IPs, loopback,
    link-local metadata endpoints, and non-HTTP schemes).
    """
    parsed = urlparse(url.strip())
    issues: List[str] = []

    if parsed.scheme not in ("https", "http"):
        issues.append(f"Disallowed scheme '{parsed.scheme}'. Only HTTPS/HTTP allowed.")
    if parsed.scheme == "http":
        issues.append("Warning: HTTP is unencrypted; HTTPS is strongly recommended.")
    if not parsed.netloc or not parsed.hostname:
        issues.append("URL must include a valid hostname.")
        return {"valid": False, "hostname": None, "scheme": parsed.scheme, "issues": issues}

    host = parsed.hostname.lower()
    if host in BLOCKED_HOSTNAMES or host.endswith(".internal") or host.endswith(".local"):
        issues.append(f"Blocked internal/loopback hostname '{host}' (SSRF protection).")

    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            issues.append(f"Blocked non-public IP address '{host}' (SSRF protection).")
    except ValueError:
        pass

    hard_errors = [i for i in issues if not i.startswith("Warning:")]
    return {
        "valid": len(hard_errors) == 0,
        "hostname": host,
        "scheme": parsed.scheme,
        "issues": issues,
    }


def sanitize_untrusted_documentation(raw_html_or_text: str) -> Dict[str, Any]:
    """
    Treats external API documentation strictly as untrusted data:
    1. Strips <script>, <style>, <iframe>, hidden elements, and HTML comments.
    2. Scans text for prompt-injection patterns and quarantines suspicious lines.
    3. Wraps output cleanly without allowing instruction overrides.
    """
    soup = BeautifulSoup(raw_html_or_text, "html.parser")

    for tag in soup(["script", "style", "iframe", "noscript", "object", "embed"]):
        tag.decompose()

    for comment in soup.find_all(string=lambda t: isinstance(t, Comment)):
        comment.extract()

    for hidden in soup.select('[style*="display:none"], [style*="display: none"], [hidden]'):
        hidden.decompose()

    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]

    alerts: List[Dict[str, str]] = []
    safe_lines: List[str] = []
    for line in lines:
        matched = False
        for regex, reason in INJECTION_PATTERNS:
            if regex.search(line):
                alerts.append({"reason": reason, "quarantined_excerpt": line[:160]})
                matched = True
                break
        if not matched:
            safe_lines.append(line)

    sanitized_text = "\n".join(safe_lines)
    return {
        "sanitized_text": sanitized_text[:40000],
        "char_count": len(sanitized_text),
        "injection_alerts": alerts,
        "prompt_injection_safe": len(alerts) == 0,
    }
