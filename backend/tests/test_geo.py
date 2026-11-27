"""Tests for the Ghana-only geo-gate, caching, and country telemetry."""

import httpx
import pytest
from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import get_settings
from app.core.security import get_country_code, require_ghana_ip
from tests.conftest import make_request


class FakeResponse:
    def __init__(self, country):
        self._country = country

    def raise_for_status(self):
        return None

    def json(self):
        return {"country": self._country}


@pytest.fixture(autouse=True)
def _reset_geo_cache():
    cache.delete_prefix("geo:")
    yield
    cache.delete_prefix("geo:")


def configure(monkeypatch, **overrides):
    values = {
        "ENVIRONMENT": "production",
        "ALLOWED_COUNTRIES": "GH",
        "IPINFO_TOKEN": "test-token",
        "TRUSTED_PROXIES": "",
        "IPINFO_CACHE_TTL": "3600",
    }
    values.update(overrides)
    for key, value in values.items():
        monkeypatch.setenv(key, value)
    get_settings.cache_clear()


async def test_development_bypass_returns_gh(monkeypatch):
    configure(monkeypatch, ENVIRONMENT="development")

    async def fail_if_called(*args, **kwargs):
        raise AssertionError("ipinfo should not be called in development")

    monkeypatch.setattr(httpx.AsyncClient, "get", fail_if_called)
    request = make_request("198.51.100.4")

    assert await require_ghana_ip(request) == "GH"
    assert request.state.country_code == "GH"


async def test_allowed_country_returns_code_and_sets_state(monkeypatch):
    configure(monkeypatch)

    async def fake_get(self, url, params=None):
        return FakeResponse("GH")

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    request = make_request("198.51.100.4")

    assert await require_ghana_ip(request) == "GH"
    assert request.state.country_code == "GH"


async def test_disallowed_country_raises_403(monkeypatch):
    configure(monkeypatch)

    async def fake_get(self, url, params=None):
        return FakeResponse("US")

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    request = make_request("198.51.100.4")

    with pytest.raises(HTTPException) as exc:
        await require_ghana_ip(request)
    assert exc.value.status_code == 403
    assert request.state.country_code == "US"


async def test_lookup_timeout_fails_closed(monkeypatch):
    configure(monkeypatch)

    async def fake_get(self, url, params=None):
        raise httpx.TimeoutException("timed out")

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    request = make_request("198.51.100.4")

    with pytest.raises(HTTPException) as exc:
        await require_ghana_ip(request)
    assert exc.value.status_code == 403
    assert request.state.country_code is None


async def test_successful_lookup_is_cached(monkeypatch):
    configure(monkeypatch)
    calls = []

    async def fake_get(self, url, params=None):
        calls.append(url)
        return FakeResponse("GH")

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    assert await get_country_code("198.51.100.4") == "GH"
    assert await get_country_code("198.51.100.4") == "GH"
    assert len(calls) == 1


async def test_failed_lookup_is_not_cached(monkeypatch):
    configure(monkeypatch)
    calls = []

    async def fake_get(self, url, params=None):
        calls.append(url)
        if len(calls) == 1:
            raise httpx.TimeoutException("timed out")
        return FakeResponse("GH")

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    assert await get_country_code("198.51.100.5") is None
    assert await get_country_code("198.51.100.5") == "GH"
    assert len(calls) == 2


async def test_missing_country_is_not_cached(monkeypatch):
    configure(monkeypatch)
    calls = []

    async def fake_get(self, url, params=None):
        calls.append(url)
        return FakeResponse(None)

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    assert await get_country_code("198.51.100.6") is None
    assert await get_country_code("198.51.100.6") is None
    assert len(calls) == 2
