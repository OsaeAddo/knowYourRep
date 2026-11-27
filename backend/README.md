# KnowYourRep — FastAPI Backend

Ghana public office accountability platform. Citizen ratings for MMDCEs.

> **Performance:** See [PERFORMANCE.md](./PERFORMANCE.md) for optimisation decisions and measured latency gains.

## Project structure

```txt
knowyourrep/
├── .env                          # Secret config values (not committed)
├── .env.example                  # Template showing what .env needs
├── .python-version               # Pins Python version for uv
├── pyproject.toml                # Project metadata & dependencies (uv)
├── uv.lock                       # uv's lockfile (like package-lock.json)
├── README.md                     # Project documentation
├── PERFORMANCE.md                # Performance engineering & latency benchmarks
├── seed_db.py                    # One-time script to populate the DB
├── knowyourrep_mmdces.csv        # Source data: Ghana MMDCEs directory
│
├── alembic.ini                   # Alembic config (placeholder URL, safe to commit)
├── alembic/
│   ├── env.py                    # Migration runner (overrides URL from .env)
│   ├── script.py.mako            # Template for generating migration files
│   └── versions/
│       └── 34b82db8071d_initial_schema.py  # Auto-generated initial migration
│
└── app/
    ├── main.py                   # FastAPI app entry point
    ├── core/
    │   ├── config.py             # Settings loader (reads .env via pydantic-settings)
    │   ├── database.py           # Async SQLAlchemy engine & session (lazy-initialized)
    │   ├── cache.py              # In-process TTL cache (no external dependencies)
    │   └── security.py           # Auth, IP hashing, geo-gating
    ├── middleware/
    │   ├── performance.py        # Request timing middleware → request_logs table
    │   └── query_tracker.py      # SQLAlchemy slow query hooks → slow_query_logs table
    ├── models/
    │   └── models.py             # SQLAlchemy ORM table definitions
    ├── schemas/
    │   └── schemas.py            # Pydantic request/response shapes
    └── routers/
        ├── router.py             # Assembles all routers into one api_router
        ├── officials.py          # Public: list/filter/search officials
        ├── ratings.py            # Public: submit & view ratings
        ├── admin.py              # Protected: CRUD officials, moderate ratings
        └── performance.py        # Protected: latency analytics & log pruning
```

## Setup

### 1. Clone and install (ensure uv is already installed on your system)

```bash
git clone <your-repo>
cd knowyourrep
uv venv
uv sync
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env — fill in DATABASE_URL, ADMIN_SECRET_KEY, IPINFO_TOKEN
```

Minimum required values in `.env`:

```env
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/knowyourrep
ADMIN_SECRET_KEY=your-long-random-secret
```

Generate an ADMIN_SECRET_KEY via:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Get a free IPINFO_TOKEN at <https://ipinfo.io> (50k req/month free tier).

### 3. Create the database

```bash
# Using Supabase: just copy the connection string
# Using local Postgres:
createdb knowyourrep
```

### 4. Run migrations

```bash
# Generate a migration after model changes
uv run alembic revision --autogenerate -m "describe what changed"

# Apply all pending migrations
uv run alembic upgrade head
```

### 5. Seed the data

Place `knowyourrep_mmdces.csv` in the project root, then:

```bash
python seed_db.py
```

This inserts all 16 regions and 261 MMDCEs.

### 6. Run the server

```bash
uv run uvicorn app.main:app --reload
```

API available at: <http://localhost:8000>
Interactive docs: <http://localhost:8000/docs>

### 7. Run the tests

```bash
uv run pytest
```

---

## API reference

### Public endpoints

| Method | Endpoint                         | Description                            |
| ------ | -------------------------------- | -------------------------------------- |
| GET    | `/api/v1/officials`              | List officials (paginated, filterable) |
| GET    | `/api/v1/officials/{id}`         | Official profile                       |
| GET    | `/api/v1/officials/stats`        | Platform stats                         |
| GET    | `/api/v1/officials/regions`      | List all regions                       |
| GET    | `/api/v1/officials/{id}/ratings` | Ratings for an official                |
| POST   | `/api/v1/officials/{id}/ratings` | Submit a rating (Ghana IPs only)       |

#### Filter params for `GET /officials`

- `?region=Ashanti` — filter by region name
- `?assembly_type=Municipal` — Metropolitan | Municipal | District
- `?search=kumasi` — name or assembly search
- `?sort_by=rating` — name | rating | rating_count
- `?page=1&page_size=20` — pagination

### Admin endpoints (require `X-Admin-Key` header)

| Method | Endpoint                                 | Description                       |
| ------ | ---------------------------------------- | --------------------------------- |
| POST   | `/api/v1/admin/officials`                | Create official                   |
| PATCH  | `/api/v1/admin/officials/{id}`           | Update official                   |
| DELETE | `/api/v1/admin/officials/{id}`           | Delete official                   |
| GET    | `/api/v1/admin/ratings/flagged`          | List flagged ratings              |
| PATCH  | `/api/v1/admin/ratings/{id}/flag`        | Flag/unflag a rating              |
| DELETE | `/api/v1/admin/ratings/{id}`             | Delete a rating                   |
| GET    | `/api/v1/admin/regions`                  | List regions                      |
| POST   | `/api/v1/admin/regions`                  | Create region                     |
| GET    | `/api/v1/admin/performance/summary`      | p50/p95/p99 per endpoint          |
| GET    | `/api/v1/admin/performance/slow-queries` | Queries exceeding 200ms threshold |
| GET    | `/api/v1/admin/performance/timeseries`   | Latency over time                 |
| GET    | `/api/v1/admin/performance/errors`       | 4xx/5xx breakdown                 |
| DELETE | `/api/v1/admin/performance/prune`        | Delete old log records            |

Admin key goes in the request header:

```text
X-Admin-Key: your-long-random-secret
```

### Rating payload

```json
POST /api/v1/officials/1/ratings
{
  "score_overall": 4,
  "score_development": 4,
  "score_visibility": 3,
  "score_responsiveness": 5,
  "comment": "Good road projects this year."
}
```

Only `score_overall` is required. The dimension scores and comment are optional.

---

## Key design decisions

**Anonymous ratings** — no user accounts. One rating per IP per official, enforced at both application and database level (unique constraint on `official_id + ip_hash`). IP is SHA-256 hashed before storage — the raw IP is never persisted. A user cannot change a rating once submitted; a `PATCH` keyed on `ip_hash` would be a separate feature.

**Rate limiting** — `POST /officials/{id}/ratings` is limited to `RATE_LIMIT_MAX` requests per `RATE_LIMIT_WINDOW` seconds per client IP (defaults: 5 per 60s). This is site-wide burst protection and is independent of the permanent one-rating-per-official rule. Counters live in process memory by default; set `RATE_LIMIT_STORAGE_URI` (for example Redis) when running multiple workers, otherwise each worker keeps its own counters.

**Trusted proxies** — forwarding headers (`X-Forwarded-For`, `X-Real-IP`) are only honoured when the immediate peer is listed in `TRUSTED_PROXIES` (comma-separated IPs/CIDRs). Behind Render or another proxy, set this to the platform's proxy ranges; otherwise every client resolves to the proxy IP and rate limiting plus duplicate detection break. When the app is directly exposed, leave it empty.

**Geo-gate** — the ratings endpoint checks the client IP country via ipinfo.io. `TRUSTED_PROXIES` determines which IP is checked. Successful lookups are cached for `IPINFO_CACHE_TTL` seconds (default 3600); failures are not cached and remain fail-closed. In `ENVIRONMENT=development` mode the gate is bypassed so you can test locally. In production, startup fails fast when `IPINFO_TOKEN` is missing, and non-GH IPs receive a 403.

**Cached aggregates** — `rating_avg_*` and `rating_count` are stored on the `officials` table and updated on every rating submission or moderation action. This keeps the directory listing fast without expensive `AVG()` joins on every read.

**In-memory TTL cache** — frequently read, rarely changed responses (directory pages, stats, regions) are cached in process memory with TTL-based expiry. Cache is invalidated on rating submission. See [PERFORMANCE.md](./PERFORMANCE.md) for TTL choices and measured impact.

**Admin auth** — simple secret key in the `X-Admin-Key` header. Good enough for MVP. Upgrade to JWT with an admin user table when you have multiple admins.
