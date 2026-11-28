import time
import re
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.metrics import HTTP_REQUESTS_TOTAL, HTTP_REQUEST_DURATION

_ID = re.compile(r"/api/v1/officials/\d+")
_ID_RATINGS = re.compile(r"/api/v1/officials/\d+/ratings")
_ADMIN_ID = re.compile(r"/api/v1/admin/officials/\d+")
_ADMIN_EDIT = re.compile(r"/api/v1/admin/officials/\d+/edit")

class PrometheusMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.url.path == "/metrics":
            return await call_next(request)

        start = time.perf_counter()
        status_code = "500"
        try:
            response = await call_next(request)
            status_code = str(response.status_code)
            return response
        except Exception:
            raise
        finally:
            duration = time.perf_counter() - start
            path = self._normalize(request.url.path)
            HTTP_REQUESTS_TOTAL.labels(request.method, path, status_code).inc()
            HTTP_REQUEST_DURATION.labels(request.method, path, status_code).observe(duration)

    def _normalize(self, path: str) -> str:
        if _ID_RATINGS.match(path): return "/api/v1/officials/{id}/ratings"
        if _ADMIN_EDIT.match(path): return "/api/v1/admin/officials/{id}/edit"
        if _ADMIN_ID.match(path):   return "/api/v1/admin/officials/{id}"
        if _ID.match(path):         return "/api/v1/officials/{id}"
        return path