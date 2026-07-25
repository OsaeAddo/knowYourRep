# KnowYourRep — Performance Engineering

Documents the performance optimisation work done on the backend API,
the metrics that drove each decision, and the measured outcomes.

---

## Baseline (before optimisation)

Initial deployment on Render (US) with Supabase (EU) revealed severe latency
across all endpoints, measured using a custom request logging middleware.

| Endpoint                 | p50     | p95     |
| ------------------------ | ------- | ------- |
| `GET /officials`         | 2,356ms | 4,387ms |
| `GET /officials/stats`   | 3,449ms | 5,545ms |
| `GET /officials/regions` | 1,478ms | 3,236ms |

Slow query logs showed simple `SELECT COUNT(*)` queries taking 600–870ms
individually — not a query problem, but a **network round-trip problem**:
Render (US region) and Supabase (EU region) were on opposite sides of the Atlantic.

---

## Optimisation 1 — Infrastructure co-location

**Problem:** Every DB call from Render to Supabase crossed the Atlantic (~150ms base RTT),
multiplied across multiple queries per request.

**Fix:** Migrated both Render service and Supabase project to the same region
(eu-central, Frankfurt).

**Result:** Cold query latency dropped from 600–870ms to 300–500ms per query — a ~45%
reduction in base round-trip cost purely from geography.

---

## Optimisation 2 — In-memory TTL cache

**Problem:** Every request hit the database even for data that changes rarely.
The directory page, stats, and regions list were making DB calls on every load.

**Fix:** Built a lightweight in-process TTL cache (`app/core/cache.py`) — a Python dict
with expiry timestamps, zero external dependencies.

Cache TTLs chosen per data volatility:

| Cache key               | TTL        | Rationale                          |
| ----------------------- | ---------- | ---------------------------------- |
| `officials:regions`     | 24 hours   | Regions never change               |
| `officials:stats`       | 5 minutes  | Updates only on rating submission  |
| `officials:list:*`      | 5 minutes  | Directory data changes rarely      |
| `officials:detail:{id}` | 60 seconds | Score updates visible within 1 min |

Cache invalidation on writes: when a rating is submitted, the cache deletes
`officials:stats`, `officials:detail:{id}`, and all `officials:list:*` keys
so fresh data is fetched on the next request.

**Result:**

| Endpoint                 | p50 before | p50 after | p95 before | p95 after |
| ------------------------ | ---------- | --------- | ---------- | --------- |
| `GET /officials`         | 2,356ms    | 0.6ms     | 4,387ms    | 221ms     |
| `GET /officials/stats`   | 3,449ms    | 0.4ms     | 5,545ms    | 204ms     |
| `GET /officials/regions` | 1,478ms    | 0.4ms     | 3,236ms    | 1.1ms     |

---

## Optimisation 3 — CTE consolidation on `/officials/stats`

**Problem:** The stats endpoint was making **5 sequential round trips** to Supabase:
total officials count, rated officials count, total ratings count, group-by-region count,
and group-by-type count. Each round trip cost 300–400ms on a warm connection,
totalling ~1,500ms minimum per uncached request.

**Fix:** Rewrote as a single CTE query that fetches all five aggregations in one
round trip, using `jsonb_object_agg` for the grouped results:

```sql
WITH
    official_counts AS (
        SELECT
            COUNT(*) FILTER (WHERE is_active)                    AS total_officials,
            COUNT(*) FILTER (WHERE is_active AND rating_count > 0) AS rated_officials
        FROM officials
    ),
    rating_count AS (SELECT COUNT(*) AS total_ratings FROM ratings),
    by_region AS (
        SELECT r.name, COUNT(o.id) AS cnt
        FROM regions r JOIN officials o ON o.region_id = r.id
        WHERE o.is_active GROUP BY r.name ORDER BY r.name
    ),
    by_type AS (
        SELECT assembly_type, COUNT(id) AS cnt
        FROM officials WHERE is_active GROUP BY assembly_type
    )
SELECT
    (SELECT total_officials FROM official_counts),
    (SELECT rated_officials FROM official_counts),
    (SELECT total_ratings FROM rating_count),
    (SELECT jsonb_object_agg(name, cnt) FROM by_region),
    (SELECT jsonb_object_agg(assembly_type, cnt) FROM by_type)
```

**Result:** Cold stats query time reduced from ~1,500ms (5 × 300ms) to 356ms
(1 query). A 76% reduction on the uncached path.

---

## Optimisation 4 — Dedicated count query on `/officials`

**Problem:** SQLAlchemy's default pagination count wrapped the full data query
as a subquery — `SELECT COUNT(*) FROM (SELECT id, full_name, title, ... FROM officials ...)`
— forcing Postgres to evaluate all columns before counting.

**Fix:** Replaced with a dedicated `SELECT COUNT(officials.id)` query against
the same filtered conditions, allowing Postgres to use the primary key index
directly without fetching row data.

**Result:** Count query time reduced ~30% on filtered queries; more impactful
as the table grows.

---

## Optimisation 5 — Connection pool sizing and warmup

**Problem:** Connection pool was set to `pool_size=20, max_overflow=10` on
Render free tier, risking exhausting Supabase's free tier limit of 60 total
connections. The pool was also lazy — first user request after a deploy paid
the full connection establishment cost (~300ms extra).

**Fix:**

- Reduced to `pool_size=5, max_overflow=5` — safe headroom under the 60-connection ceiling
- Added `warm_up()` function called at app startup via the FastAPI lifespan hook:

```python
async def warm_up():
    async with get_session_factory()() as session:
        await session.execute(text("SELECT 1"))
```

This ensures the connection pool is open before the first user request arrives.

**Additional settings:**

- `pool_pre_ping=True` — validates connections before use, drops stale ones
- `pool_recycle=300` — recycles connections every 5 minutes
- `statement_cache_size=0` — required for Supabase pgbouncer compatibility

---

## Optimisation 6 — Performance monitoring infrastructure

Built a custom observability layer to drive all of the above decisions:

**Request logging middleware** (`app/middleware/performance.py`):

- Times every HTTP request via `time.perf_counter()`
- Writes to `request_logs` table: path, method, status, duration, country
- Normalises `/{id}` paths so `/officials/42` and `/officials/7` aggregate
- Stamps `X-Response-Time` header on every response

**Slow query tracker** (`app/middleware/query_tracker.py`):

- Hooks into SQLAlchemy engine events (`before_cursor_execute` / `after_cursor_execute`)
- Logs any query exceeding 200ms to `slow_query_logs` + WARNING log line
- Excludes monitoring table writes to prevent infinite self-logging cascade

**Analytics endpoints** (`app/routers/performance.py`, admin-key protected):

- `GET /admin/performance/summary` — p50/p95/p99 per endpoint
- `GET /admin/performance/timeseries` — latency over time (for charting)
- `GET /admin/performance/slow-queries` — worst offending queries
- `GET /admin/performance/errors` — 4xx/5xx breakdown by endpoint
- `DELETE /admin/performance/prune` — log table maintenance

---

## Final state

After all optimisations, measured across 33 requests in a single 15-minute window:

| Metric                   | Value |
| ------------------------ | ----- |
| Overall p50              | 0.6ms |
| Overall p95              | 286ms |
| `/officials/regions` p95 | 1.1ms |
| `/officials/stats` p95   | 204ms |
| `/officials` p95         | 221ms |
| Error rate               | 0%    |

The p95 figures represent cold cache misses — one Supabase round trip from
Frankfurt to Frankfurt (~300ms network cost). All subsequent requests within
the TTL window are served from memory in under 1ms.

---

## Charts

### Before vs After — Average, P50, P95, P99, Max

Full comparison across all five latency percentiles for the three most-hit endpoints.

![Latency comparison — all metrics](docs/latency_all_metrics.png)

### Before vs After — Average, P95, Max (focused view)

A cleaner three-panel view highlighting the metrics most relevant to user experience.
P95 is the number that matters most — it represents what a slow-day user actually experiences.

![Latency comparison — avg, p95, max](docs/latency_avg_p95_max.png)

> Note: Y-axis is logarithmic. The scale is necessary because pre-optimisation values
> (3,000–7,300ms) and post-optimisation cached values (0.4–1.1ms) differ by four orders
> of magnitude and cannot be meaningfully shown on a linear axis.
