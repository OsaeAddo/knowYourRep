"""
Slow query tracker.

Hooks into SQLAlchemy's engine events to time every DB statement.
Any query that exceeds SLOW_QUERY_THRESHOLD_MS is logged to the
slow_query_logs table AND emitted as a WARNING so it appears in
your server logs immediately.

Usage — call setup_query_tracking(engine) once at app startup,
after the engine is created.
"""

import time
import uuid
import logging
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncEngine
from app.core.database import AsyncSessionLocal

logger = logging.getLogger("knowyourrep.slowquery")

SLOW_QUERY_THRESHOLD_MS = 200  # queries slower than this get flagged


def setup_query_tracking(engine: AsyncEngine) -> None:
    """Attach before/after cursor execute hooks to the sync engine."""
    sync_engine = engine.sync_engine

    @event.listens_for(sync_engine, "before_cursor_execute")
    def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        conn.info.setdefault("query_start_time", []).append(time.perf_counter())

    @event.listens_for(sync_engine, "after_cursor_execute")
    def after_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        total_ms = (time.perf_counter() - conn.info["query_start_time"].pop()) * 1000

        if total_ms >= SLOW_QUERY_THRESHOLD_MS:
            # Truncate for storage — full queries can be huge
            short = statement.strip()[:500]

            logger.warning(
                "SLOW QUERY %.1fms — %s",
                total_ms,
                short[:120].replace("\n", " "),
            )

            # Async log to DB — best effort
            import asyncio
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    loop.create_task(_log_slow_query(short, total_ms))
            except RuntimeError:
                pass  # no event loop — skip DB log, warning already emitted


async def _log_slow_query(statement: str, duration_ms: float) -> None:
    try:
        async with AsyncSessionLocal() as session:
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
