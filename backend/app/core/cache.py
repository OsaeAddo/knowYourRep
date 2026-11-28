"""
Simple in-process TTL cache.

No Redis, no external dependencies — stores values in a dict with
an expiry timestamp. Good enough for single-process deployments (Render
free tier runs one worker). If you scale to multiple workers later,
swap this for Redis.
"""

import time
import asyncio
from typing import Any, Callable, Optional
from functools import wraps

from app.core.metrics import CACHE_HITS_TOTAL, CACHE_MISSES_TOTAL


class TTLCache:
    def __init__(self):
        self._store: dict[str, tuple[Any, float]] = {}

    def get(self, key: str) -> Optional[Any]:
        if key not in self._store:
            CACHE_MISSES_TOTAL.labels(cache_name="memory").inc()
            return None
        value, expires_at = self._store[key]
        if time.monotonic() > expires_at:
            CACHE_MISSES_TOTAL.labels(cache_name="memory").inc()
            del self._store[key]
            return None
        CACHE_HITS_TOTAL.labels(cache_name="memory").inc()
        return value

    def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        self._store[key] = (value, time.monotonic() + ttl_seconds)

    def delete(self, key: str) -> None:
        self._store.pop(key, None)

    def delete_prefix(self, prefix: str) -> None:
        keys = [k for k in self._store if k.startswith(prefix)]
        for k in keys:
            del self._store[k]


# Module-level singleton — shared across all requests in the process
cache = TTLCache()


def cached(key: str, ttl_seconds: int):
    """
    Async function decorator. Caches the return value for ttl_seconds.

    Usage:
        @cached("officials:stats", ttl_seconds=60)
        async def get_stats(db): ...
    """
    def decorator(fn: Callable):
        @wraps(fn)
        async def wrapper(*args, **kwargs):
            hit = cache.get(key)
            if hit is not None:
                return hit
            result = await fn(*args, **kwargs)
            cache.set(key, result, ttl_seconds)
            return result
        return wrapper
    return decorator
