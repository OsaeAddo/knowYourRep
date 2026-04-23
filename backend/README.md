# KnowYourRep — FastAPI Backend

Ghana public office accountability platform. Citizen ratings for MMDCEs.

## Project structure

```txt
knowyourrep/
├── app/
│   ├── core/
│   │   ├── config.py        # Settings from .env
│   │   ├── database.py      # SQLAlchemy async engine + session
│   │   └── security.py      # Admin auth, IP hashing, geo-gate
│   ├── models/
│   │   └── models.py        # SQLAlchemy ORM models
│   ├── routers/
│   │   ├── officials.py     # GET /officials — public directory
│   │   ├── ratings.py       # POST/GET ratings — geo-gated
│   │   └── admin.py         # Admin CRUD — key-protected
│   ├── schemas/
│   │   └── schemas.py       # Pydantic request/response models
│   └── main.py              # App entry point
├── alembic/                 # Database migrations
├── seed_db.py               # One-time data seed script
├── knowyourrep_mmdces.csv   # Source data (261 MMDCEs)
├── requirements.txt
└── .env.example
```

## Setup

### 1. Clone and install(ensure uv is already installed on your system)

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

```environment
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/knowyourrep
ADMIN_SECRET_KEY=your-long-random-secret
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
alembic revisions --autogenerate -m "describe what changed"
alembic upgrade head
```

Or let the app create tables automatically on first run (dev only).

### 5. Seed the data

Place `knowyourrep_mmdces.csv` in the project root, then:

```bash
python seed_db.py
```

This inserts all 16 regions and 261 MMDCEs.

### 6. Run the server

```bash
uvicorn app.main:app --reload
```

API available at: <http://localhost:8000>
Interactive docs: <http://localhost:8000/docs>

---

## API reference

### Public endpoints

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| GET | `/api/v1/officials` | List officials (paginated, filterable) |
| GET | `/api/v1/officials/{id}` | Official profile |
| GET | `/api/v1/officials/stats` | Platform stats |
| GET | `/api/v1/officials/regions` | List all regions |
| GET | `/api/v1/officials/{id}/ratings` | Ratings for an official |
| POST | `/api/v1/officials/{id}/ratings` | Submit a rating (Ghana IPs only) |

#### Filter params for `GET /officials`

- `?region=Ashanti` — filter by region name
- `?assembly_type=Municipal` — Metropolitan | Municipal | District
- `?search=kumasi` — name or assembly search
- `?sort_by=rating` — name | rating | rating_count
- `?page=1&page_size=20` — pagination

### Admin endpoints (require `X-Admin-Key` header)

| Method | Endpoint | Description |
| -------- | ---------- | ------------- |
| POST | `/api/v1/admin/officials` | Create official |
| PATCH | `/api/v1/admin/officials/{id}` | Update official |
| DELETE | `/api/v1/admin/officials/{id}` | Delete official |
| GET | `/api/v1/admin/ratings/flagged` | List flagged ratings |
| PATCH | `/api/v1/admin/ratings/{id}/flag` | Flag/unflag a rating |
| DELETE | `/api/v1/admin/ratings/{id}` | Delete a rating |
| GET | `/api/v1/admin/regions` | List regions |
| POST | `/api/v1/admin/regions` | Create region |

Admin key goes in the request header:

```environment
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

## Deployment (Render + Supabase)

1. Push to GitHub
2. Create a Supabase project → copy the `postgresql+asyncpg://` connection string
3. Create a Render web service → connect your repo
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Add all `.env` values as environment variables in Render dashboard
4. Run `alembic upgrade head` via Render shell
5. Run `python seed_db.py` via Render shell

---

## Key design decisions

**Anonymous ratings** — no user accounts. One rating per IP per official, enforced at both application and database level (unique constraint on `official_id + ip_hash`). IP is SHA-256 hashed before storage — the raw IP is never persisted.

**Geo-gate** — ratings endpoint checks IP country via ipinfo.io. In `ENVIRONMENT=development` mode, the gate is bypassed so you can test locally. On production, non-GH IPs receive a 403.

**Cached aggregates** — `rating_avg_*` and `rating_count` are stored on the `officials` table and updated on every rating submission or moderation action. This keeps the directory listing fast without expensive `AVG()` joins on every request.

**Admin auth** — simple secret key in the `X-Admin-Key` header. Good enough for MVP. Upgrade to JWT with an admin user table when you have multiple admins.
