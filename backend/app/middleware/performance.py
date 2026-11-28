import time
import uuid
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response
from sqlalchemy import text
from app.core.database import get_session_factory
import logging

logger = logging.getLogger("knowyourrep.perf")


class PerformanceMiddleware(BaseHTTPMiddleware):
    """
    Times every request and writes a row to request_logs.

    Captures:
      - endpoint path (normalised — /officials/42 → /officials/{id})
      - HTTP method
      - status code
      - duration_ms  (wall-clock time for the full request)
      - client country (set on request.state by the geo-gate, if present)

    Skips logging for: /health, /docs, /redoc, /openapi.json
    """

    SKIP_PATHS = {"/health", "/docs", "/redoc", "/openapi.json", "/"}

    async def dispatch(self, request: Request, call_next) -> Response:
        if request.url.path in self.SKIP_PATHS:
            return await call_next(request)

        start    = time.perf_counter()
        response = await call_next(request)
        duration = (time.perf_counter() - start) * 1000  # → ms

        path    = _normalise_path(request.url.path)
        method  = request.method
        status  = response.status_code
        country = getattr(request.state, "country_code", None)

        # Fire-and-forget log — never block the response
        try:
            async with get_session_factory()() as session:
                await session.execute(
                    text("""
                        INSERT INTO request_logs
                            (id, path, method, status_code, duration_ms, country_code)
                        VALUES
                            (:id, :path, :method, :status, :duration, :country)
                    """),
                    {
                        "id":       str(uuid.uuid4()),
                        "path":     path,
                        "method":   method,
                        "status":   status,
                        "duration": round(duration, 2),
                        "country":  country,
                    },
                )
                await session.commit()
        except Exception as exc:
            # Never crash a request because of monitoring
            logger.warning("Failed to write request log: %s", exc)

        # Expose latency in response header (useful for frontend devtools)
        response.headers["X-Response-Time"] = f"{duration:.1f}ms"
        return response


def _normalise_path(path: str) -> str:
    """
    Replace numeric path segments with {id} so that
    /officials/42 and /officials/7 aggregate as one endpoint.
    """
    parts = path.split("/")
    return "/".join("{id}" if part.isdigit() else part for part in parts)
