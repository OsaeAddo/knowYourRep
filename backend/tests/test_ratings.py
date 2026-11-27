"""Tests for duplicate-rating handling without a live database."""

from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.core.database import get_db
from app.core.limiter import limiter
from app.core.security import require_ghana_ip
from app.routers.ratings import router as ratings_router


class FakeResult:
    def __init__(self, scalar=None, row=None):
        self._scalar = scalar
        self._row = row

    def scalar_one_or_none(self):
        return self._scalar

    def one(self):
        return self._row


class FakeSession:
    def __init__(self, results, flush_error=None):
        self._results = list(results)
        self._flush_error = flush_error
        self.rolled_back = False
        self.added = None

    async def execute(self, statement):
        if self._results:
            return self._results.pop(0)
        return FakeResult()

    def add(self, obj):
        self.added = obj

    async def flush(self):
        if self._flush_error:
            raise self._flush_error

    async def rollback(self):
        self.rolled_back = True

    async def refresh(self, obj):
        obj.id = 1
        obj.is_flagged = False
        obj.created_at = datetime.now(timezone.utc)


OFFICIAL = SimpleNamespace(id=1)
PAYLOAD = {"score_overall": 4}


@pytest.fixture
def make_client(monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_MAX", "1000")
    monkeypatch.setenv("RATE_LIMIT_WINDOW", "60")
    monkeypatch.setenv("TRUSTED_PROXIES", "")
    get_settings.cache_clear()
    limiter.reset()

    app = FastAPI()
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.include_router(ratings_router)

    def factory(session):
        async def override_get_db():
            yield session

        app.dependency_overrides[get_db] = override_get_db
        app.dependency_overrides[require_ghana_ip] = lambda: "GH"
        return TestClient(app)

    yield factory

    app.dependency_overrides.clear()
    limiter.reset()
    get_settings.cache_clear()


def test_first_rating_returns_201(make_client):
    session = FakeSession(
        [
            FakeResult(scalar=OFFICIAL),
            FakeResult(scalar=None),
            FakeResult(row=(0, None, None, None, None)),
            FakeResult(),
        ]
    )
    client = make_client(session)

    response = client.post("/officials/1/ratings", json=PAYLOAD)

    assert response.status_code == 201
    assert session.added is not None
    assert session.added.country_code == "GH"


def test_duplicate_precheck_returns_409(make_client):
    session = FakeSession(
        [
            FakeResult(scalar=OFFICIAL),
            FakeResult(scalar=7),
        ]
    )
    client = make_client(session)

    response = client.post("/officials/1/ratings", json=PAYLOAD)

    assert response.status_code == 409
    assert "already rated" in response.json()["detail"]
    assert session.added is None


def test_integrity_error_on_flush_returns_409(make_client):
    session = FakeSession(
        [
            FakeResult(scalar=OFFICIAL),
            FakeResult(scalar=None),
        ],
        flush_error=IntegrityError("insert", {}, Exception("duplicate key")),
    )
    client = make_client(session)

    response = client.post("/officials/1/ratings", json=PAYLOAD)

    assert response.status_code == 409
    assert session.rolled_back is True
    assert "already rated" in response.json()["detail"]
