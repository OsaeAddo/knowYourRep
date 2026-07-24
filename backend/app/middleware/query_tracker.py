"""
Slow query tracker.

Hooks into SQLAlchemy's engine events to time every DB statement.
Any query exceeding SLOW_QUERY_THRESHOLD_MS is logged to slow_query_logs
AND emitted as a WARNING so it appears in server logs immediately.

Call setup_query_tracking(engine) once at app startup.
"""

import time
import uuid
import logging
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncEngine

logger = logging.getLogger("knowyourrep.slowquery")

SLOW_QUERY_THRESHOLD_MS = 200

# Statements containing any of these strings are excluded from tracking.
# Prevents the monitoring inserts from triggering themselves.
EXCLUDED_STATEMENTS = (
    "slow_query_logs",
    "request_logs",
)


def _is_excluded(statement: str) -> bool:
    s = statement.lower()
    return any(term in s for term in EXCLUDED_STATEMENTS)


def setup_query_tracking(engine: AsyncEngine) -> None:
    """Attach before/after cursor execute hooks to the sync engine."""
    sync_engine = engine.sync_engine

    @event.listens_for(sync_engine, "before_cursor_execute")
    def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        conn.info.setdefault("query_start_time", []).append(time.perf_counter())

    @event.listens_for(sync_engine, "after_cursor_execute")
    def after_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        total_ms = (time.perf_counter() - conn.info["query_start_time"].pop()) * 1000

        # Skip monitoring table writes — prevents infinite self-logging cascade
        if _is_excluded(statement):
            return

        if total_ms >= SLOW_QUERY_THRESHOLD_MS:
            short = statement.strip()[:500]

            logger.warning(
                "SLOW QUERY %.1fms — %s",
                total_ms,
                short[:120].replace("\n", " "),
            )

            import asyncio
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    loop.create_task(_log_slow_query(short, total_ms))
            except RuntimeError:
                pass


async def _log_slow_query(statement: str, duration_ms: float) -> None:
    from app.core.database import get_session_factory
    try:
        async with get_session_factory()() as session:
            await session.execute(
                text("""
                    INSERT INTO slow_query_logs (id, statement, duration_ms)
                    VALUES (:id, :stmt, :dur)
                """),
                {"id": str(uuid.uuid4()), "stmt": statement, "dur": round(duration_ms, 2)},
            )
            await session.commit()
    except Exception as exc:
        logger.debug("Could not persist slow query log: %s", exc)