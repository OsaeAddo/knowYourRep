import hashlib
import httpx
from fastapi import Header, HTTPException, Request, status
from app.core.config import get_settings

settings = get_settings()


def verify_admin(x_admin_key: str = Header(...)) -> None:
    """Dependency — validates the admin secret key header."""
    if x_admin_key != settings.admin_secret_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin key",
        )


def hash_ip(ip: str) -> str:
    """One-way hash of an IP address for anonymous tracking."""
    salted = f"knowyourrep:{ip}"
    return hashlib.sha256(salted.encode()).hexdigest()


def get_client_ip(request: Request) -> str:
    """Extract real client IP, respecting common proxy headers."""
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()
    return request.client.host


async def get_country_code(ip: str) -> str | None:
    """
    Look up the country code for an IP via ipinfo.io.
    Returns None on failure so the caller can decide to block or allow.
    """
    if ip in ("127.0.0.1", "::1", "testclient"):
        # Allow localhost in dev — set ENVIRONMENT=development to bypass geo-gate
        return "GH" if settings.environment == "development" else None

    token = settings.ipinfo_token
    url = f"https://ipinfo.io/{ip}/json"
    params = {"token": token} if token else {}

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
            return data.get("country")
    except Exception:
        return None


async def require_ghana_ip(request: Request) -> str:
    """
    Dependency — raises 403 if the request does not originate from Ghana.
    Returns the country code string on success.
    """
    if settings.environment == "development":
        return "GH"

    ip = get_client_ip(request)
    country = await get_country_code(ip)

    if country not in settings.allowed_countries_list:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ratings are only available from Ghana.",
        )
    return country
