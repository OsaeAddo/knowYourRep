"""Tests for enforced per-IP rate limiting on rating submission."""

import pytest
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.core.limiter import limiter

app = FastAPI()
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.get("/limited")
@limiter.limit(
    lambda: (
        f"{get_settings().rate_limit_max}/{get_settings().rate_limit_window}seconds"
    )
)
async def limited(request: Request):
    return {"ok": True}


@pytest.fixture(autouse=True)
def _configure(monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_MAX", "2")
    monkeypatch.setenv("RATE_LIMIT_WINDOW", "60")
    monkeypatch.setenv("TRUSTED_PROXIES", "")
    get_settings.cache_clear()
    limiter.reset()
    yield
    limiter.reset()
    get_settings.cache_clear()


def client(host: str = "192.0.2.10") -> TestClient:
    return TestClient(app, client=(host, 50000))


def test_requests_below_limit_are_allowed():
    with client() as c:
        assert c.get("/limited").status_code == 200
        assert c.get("/limited").status_code == 200


def test_requests_above_limit_return_429():
    with client() as c:
        assert c.get("/limited").status_code == 200
        assert c.get("/limited").status_code == 200
        assert c.get("/limited").status_code == 429


def test_spoofed_forwarded_for_does_not_create_new_bucket():
    with client() as c:
        assert c.get("/limited", headers={"X-Forwarded-For": "9.9.9.9"}).status_code == 200
        assert c.get("/limited", headers={"X-Forwarded-For": "8.8.8.8"}).status_code == 200
        assert c.get("/limited", headers={"X-Forwarded-For": "7.7.7.7"}).status_code == 429


def test_different_client_ips_get_independent_buckets():
    with client("192.0.2.10") as first:
        assert first.get("/limited").status_code == 200
        assert first.get("/limited").status_code == 200
        assert first.get("/limited").status_code == 429

    with client("192.0.2.11") as second:
        assert second.get("/limited").status_code == 200
        assert second.get("/limited").status_code == 200


def test_trusted_proxy_uses_forwarded_client_for_key(monkeypatch):
    monkeypatch.setenv("TRUSTED_PROXIES", "10.0.0.1")
    get_settings.cache_clear()
    limiter.reset()

    with client("10.0.0.1") as c:
        assert c.get("/limited", headers={"X-Forwarded-For": "198.51.100.1"}).status_code == 200
        assert c.get("/limited", headers={"X-Forwarded-For": "198.51.100.1"}).status_code == 200
        # A different forwarded client gets a fresh bucket.
        assert c.get("/limited", headers={"X-Forwarded-For": "198.51.100.2"}).status_code == 200
        assert c.get("/limited", headers={"X-Forwarded-For": "198.51.100.2"}).status_code == 200
        assert c.get("/limited", headers={"X-Forwarded-For": "198.51.100.2"}).status_code == 429
