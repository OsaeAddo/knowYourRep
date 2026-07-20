"""
GET /api/v1/admin/performance

Returns latency percentiles, error rates, and slowest queries
for the last N hours. Admin-key protected.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.database import get_db
from app.core.security import verify_admin

router = APIRouter(
    prefix="/admin/performance",
    tags=["admin", "performance"],
    dependencies=[Depends(verify_admin)],
)


@router.get("/summary")
async def performance_summary(
    hours: int = Query(24, ge=1, le=168, description="Lookback window in hours"),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns per-endpoint latency percentiles (p50, p95, p99),
    request counts, and error rates for the last `hours` hours.
    """
    rows = (await db.execute(text("""
        SELECT
            path,
            method,
            COUNT(*)                                        AS total_requests,
            ROUND(AVG(duration_ms)::numeric, 1)            AS avg_ms,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP
                  (ORDER BY duration_ms)::numeric, 1)      AS p50_ms,
            ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP
                  (ORDER BY duration_ms)::numeric, 1)      AS p95_ms,
            ROUND(PERCENTILE_CONT(0.99) WITHIN GROUP
                  (ORDER BY duration_ms)::numeric, 1)      AS p99_ms,
            ROUND(MAX(duration_ms)::numeric, 1)            AS max_ms,
            SUM(CASE WHEN status_code >= 500 THEN 1 ELSE 0 END)  AS error_5xx,
            SUM(CASE WHEN status_code >= 400
                      AND status_code < 500 THEN 1 ELSE 0 END)   AS error_4xx
        FROM request_logs
        WHERE created_at >= NOW() - INTERVAL ':hours hours'
        GROUP BY path, method
        ORDER BY p95_ms DESC NULLS LAST
    """), {"hours": hours})).mappings().all()

    return {
        "window_hours": hours,
        "endpoints": [dict(r) for r in rows],
    }


@router.get("/timeseries")
async def latency_timeseries(
    hours: int = Query(24, ge=1, le=168),
    bucket_minutes: int = Query(15, ge=5, le=60),
    db: AsyncSession = Depends(get_db),
):
    """
    p50 and p95 latency bucketed into time intervals.
    Feed this into a line chart on a dashboard.
    """
    rows = (await db.execute(text("""
        SELECT
            DATE_TRUNC('minute', created_at) -
              (EXTRACT(MINUTE FROM created_at)::int % :bucket * INTERVAL '1 minute')
                                                        AS bucket,
            COUNT(*)                                    AS requests,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP
                  (ORDER BY duration_ms)::numeric, 1)  AS p50_ms,
            ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP
                  (ORDER BY duration_ms)::numeric, 1)  AS p95_ms
        FROM request_logs
        WHERE created_at >= NOW() - INTERVAL ':hours hours'
        GROUP BY bucket
        ORDER BY bucket ASC
    """), {"hours": hours, "bucket": bucket_minutes})).mappings().all()

    return {
        "window_hours": hours,
        "bucket_minutes": bucket_minutes,
        "series": [dict(r) for r in rows],
    }


@router.get("/slow-queries")
async def slow_queries(
    hours: int = Query(24, ge=1, le=168),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    Most recent slow queries (those exceeding SLOW_QUERY_THRESHOLD_MS).
    """
    rows = (await db.execute(text("""
        SELECT id, statement, duration_ms, created_at
        FROM slow_query_logs
        WHERE created_at >= NOW() - INTERVAL ':hours hours'
        ORDER BY duration_ms DESC
        LIMIT :limit
    """), {"hours": hours, "limit": limit})).mappings().all()

    return {
        "window_hours": hours,
        "slow_queries": [dict(r) for r in rows],
    }


@router.get("/errors")
async def error_breakdown(
    hours: int = Query(24, ge=1, le=168),
    db: AsyncSession = Depends(get_db),
):
    """
    Error rate by endpoint and status code for the window.
    """
    rows = (await db.execute(text("""
        SELECT
            path,
            method,
            status_code,
            COUNT(*) AS count
        FROM request_logs
        WHERE status_code >= 400
          AND created_at >= NOW() - INTERVAL ':hours hours'
        GROUP BY path, method, status_code
        ORDER BY count DESC
    """), {"hours": hours})).mappings().all()

    return {
        "window_hours": hours,
        "errors": [dict(r) for r in rows],
    }


@router.delete("/prune")
async def prune_old_logs(
    older_than_days: int = Query(90, ge=7, le=365),
    db: AsyncSession = Depends(get_db),
):
    """
    Delete logs older than N days to keep the table lean.
    Run this via a cron job or call it manually.
    """
    r_result = await db.execute(text("""
        DELETE FROM request_logs
        WHERE created_at < NOW() - INTERVAL ':days days'
    """), {"days": older_than_days})

    q_result = await db.execute(text("""
        DELETE FROM slow_query_logs
        WHERE created_at < NOW() - INTERVAL ':days days'
    """), {"days": older_than_days})

    return {
        "request_logs_deleted": r_result.rowcount,
        "slow_query_logs_deleted": q_result.rowcount,
        "older_than_days": older_than_days,
    }
