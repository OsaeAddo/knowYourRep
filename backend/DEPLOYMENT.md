# Deployment (Render + Supabase)

1. Push to GitHub
2. Create a Supabase project → copy the `postgresql+asyncpg://` connection string
3. Create a Render web service → connect your repo
   - Set the root directory to `backend`  
   - Build command: `pip install -r requirements.txt` or if only pyproject.toml: `uv sync --freeze`
   - Start command: `uv run --active uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Add all `.env` values as environment variables in Render dashboard
4. Run `alembic upgrade head` via Render shell
5. Run `python seed_db.py` via Render shell
