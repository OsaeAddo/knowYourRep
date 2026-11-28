# Deployment (Render + Supabase)

1. Push to GitHub
2. Create a Supabase project → copy the `postgresql+asyncpg://` connection string
3. Create a Render web service → connect your repo
   - Set the root directory to `backend`
   - Build command: `uv sync --frozen`
   - Start command: `uv run --active uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Add all `.env` values as environment variables in the Render dashboard
4. Run `alembic upgrade head` via the Render shell
5. Run `python seed_db.py` via the Render shell

## Required production configuration

Beyond `DATABASE_URL` and `ADMIN_SECRET_KEY`, production needs:

| Variable | Required | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | yes | Must not be `development`; otherwise the geo-gate is bypassed. |
| `IPINFO_TOKEN` | yes | Country lookup for the Ghana-only gate. Startup fails fast when empty in non-development mode. |
| `TRUSTED_PROXIES` | strongly recommended | Comma-separated proxy/CDN IPs or CIDRs that terminate client connections. |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW` | no | Rating POST burst limit per IP. Defaults: 5 per 60 seconds. |
| `RATE_LIMIT_STORAGE_URI` | multi-worker only | Shared limiter store, e.g. `redis://...`. Without it, counters are per process. |
| `IPINFO_CACHE_TTL` | no | Seconds to cache successful country lookups. Default: 3600. |

### Setting `TRUSTED_PROXIES`

- Set it to the proxy/CDN ranges that actually connect to your app (for Render, the platform's published egress/proxy ranges).
- Forwarding headers are only honoured when the immediate peer is inside this list. A forged `X-Forwarded-For` from an untrusted caller is ignored.
- Do **not** use a blanket `*` unless the platform is known to overwrite client-supplied forwarding headers.
- If the app is directly exposed to the internet, leave it empty.
- If it is empty behind a proxy, **every client resolves to the proxy IP**. Rate limiting then applies to the whole site as one bucket, and the permanent one-rating-per-IP-per-official rule blocks every other citizen after the first rating on an official. The app logs a startup warning in this case.

## Verifying the deployment

From outside Ghana:

- `POST /api/v1/officials/{id}/ratings` should return 403.
- From a Ghana IP it should return 201.
- Send `X-Forwarded-For: 9.9.9.9` from an untrusted client; it must not change the result.
- Confirm client IPs behind the proxy are distinct: check `request_logs` rows or logs after requests from two different networks.

Rate limiting and telemetry:

- More than `RATE_LIMIT_MAX` rating POSTs within `RATE_LIMIT_WINDOW` from one IP should return 429.
- `/metrics` should show `knowyourrep_http_requests_total` entries with status `429`.
- `request_logs.country_code` should be populated for successful rating requests.
