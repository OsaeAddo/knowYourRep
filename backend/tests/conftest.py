"""Shared pytest fixtures for the backend test suite."""

import os

import pytest
from starlette.requests import Request

# Settings requires these; provide safe placeholders before app modules import.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost/test")
os.environ.setdefault("ADMIN_SECRET_KEY", "test-admin-key")


def make_request(client_host: str | None, headers: dict[str, str] | None = None) -> Request:
    """Build a minimal Starlette Request for unit tests."""
    raw_headers = [
        (name.lower().encode(), value.encode())
        for name, value in (headers or {}).items()
    ]
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": raw_headers,
        "client": (client_host, 12345) if client_host else None,
    }
    return Request(scope)


@pytest.fixture(autouse=True)
def _clear_settings_cache():
    from app.core.config import get_settings

    get_settings.cache_clear()
    yield
    get_settings.cache_clear()
