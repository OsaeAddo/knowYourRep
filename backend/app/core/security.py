import hashlib
import ipaddress
import logging

import httpx
from fastapi import Header, HTTPException, Request, status

from app.core.cache import cache
from app.core.config import get_settings

logger = logging.getLogger(__name__)


def verify_admin(x_admin_key: str = Header(...)) -> None:
    """Dependency — validates the admin secret key header."""
    if x_admin_key != get_settings().admin_secret_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin key",
        )


def hash_ip(ip: str) -> str:
    """One-way hash of an IP address for anonymous tracking."""
    salted = f"knowyourrep:{ip}"
    return hashlib.sha256(salted.encode()).hexdigest()


def _parse_ip(value: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    try:
        return ipaddress.ip_address(value.strip())
    except ValueError:
        return None


def _is_trusted_proxy(ip: ipaddress.IPv4Address | ipaddress.IPv6Address, trusted: list[str]) -> bool:
    for entry in trusted:
        try:
            network = ipaddress.ip_network(entry, strict=False)
        except ValueError:
            logger.warning("Ignoring invalid TRUSTED_PROXIES entry: %s", entry)
            continue
        if ip.version == network.version and ip in network:
            return True
    return False


def get_client_ip(request: Request) -> str:
    """
    Resolve the real client IP.

    Forwarding headers are only honoured when the immediate peer is a trusted
    proxy. Otherwise the peer address is returned, so a spoofed
    ``X-Forwarded-For`` cannot influence rate limiting or geo-gating.
    """
    peer = request.client.host if request.client else None
    if not peer:
        return "unknown"

    settings = get_settings()
    trusted = settings.trusted_proxy_list
    if not trusted:
        return peer

    peer_ip = _parse_ip(peer)
    if peer_ip is None or not _is_trusted_proxy(peer_ip, trusted):
        # Direct/untrusted caller: ignore any forwarding headers.
        return peer

    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        # Walk right-to-left, skipping trusted proxies. The first untrusted
        # valid address is the closest client we can vouch for.
        for entry in reversed(forwarded_for.split(",")):
            candidate = _parse_ip(entry)
            if candidate is None:
                logger.warning("Ignoring malformed X-Forwarded-For entry: %r", entry)
                continue
            if _is_trusted_proxy(candidate, trusted):
                continue
            return str(candidate)
        return peer

    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        candidate = _parse_ip(real_ip)
        if candidate is not None:
            return str(candidate)
        logger.warning("Ignoring malformed X-Real-IP entry: %r", real_ip)

    return peer


async def get_country_code(ip: str) -> str | None:
    """
    Look up the country code for an IP via ipinfo.io.
    Successful lookups are cached for ``IPINFO_CACHE_TTL`` seconds. Returns
    None on failure so the caller can decide to block or allow.
    """
    settings = get_settings()
    if ip in ("127.0.0.1", "::1", "testclient"):
        # Allow localhost in dev — set ENVIRONMENT=development to bypass geo-gate
        return "GH" if settings.environment == "development" else None

    cache_key = f"geo:country:{ip}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    token = settings.ipinfo_token
    url = f"https://ipinfo.io/{ip}/json"
    params = {"token": token} if token else {}

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
    except Exception as exc:
        logger.warning("ipinfo lookup failed for %s: %s", ip, exc)
        return None

    country = data.get("country")
    if not country:
        logger.warning("ipinfo returned no country for %s", ip)
        return None

    cache.set(cache_key, country, settings.ipinfo_cache_ttl)
    return country


async def require_ghana_ip(request: Request) -> str:
    """
    Dependency — raises 403 if the request does not originate from Ghana.
    Returns the country code string on success.
    """
    settings = get_settings()
    if settings.environment == "development":
        request.state.country_code = "GH"
        return "GH"

    ip = get_client_ip(request)
    country = await get_country_code(ip)
    request.state.country_code = country

    if country not in settings.allowed_countries_list:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ratings are only available from Ghana.",
        )
    return country
