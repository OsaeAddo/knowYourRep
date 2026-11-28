"""Shared slowapi limiter.

Keys on the trusted-proxy-aware client IP so rate limits cannot be bypassed
with spoofed forwarding headers. Storage defaults to per-process memory; set
``RATE_LIMIT_STORAGE_URI`` (for example a Redis URL) when running more than
one worker.
"""

from slowapi import Limiter

from app.core.config import get_settings
from app.core.security import get_client_ip

settings = get_settings()

limiter = Limiter(
    key_func=get_client_ip,
    storage_uri=settings.rate_limit_storage_uri or "memory://",
)
