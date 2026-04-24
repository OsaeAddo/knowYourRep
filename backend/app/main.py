from contextlib import asynccontextmanager
from dotenv import load_dotenv
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import logging

env_path = Path(__file__).parent.parent / ".env" # Points to 'backend/'
load_dotenv(dotenv_path=env_path)

from app.core.config import get_settings
from app.core.database import get_engine, Base
from app.routers.router import api_router

settings = get_settings()

limiter = Limiter(key_func=get_remote_address)

# Enable debug logging
logging.basicConfig(
    # filename='myapp.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup if they don't exist
    # In production, use Alembic migrations instead
    # async with get_engine().begin() as conn:
    #     await conn.run_sync(Base.metadata.create_all)
    yield
    await get_engine().dispose()


app = FastAPI(
    title="KnowYourRep API",
    description="Ghana public office accountability platform — MMDCEs directory and citizen ratings.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    # allow_origins=[
    #     settings.cors_origins_list,
    #     "http://localhost:3000", 
    #     "http://localhost:3001", 
    #     "http://127.0.0.1:3000",
    # ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(api_router, prefix="/api/v1")

@app.get("/", tags=["health"])
async def root():
    return {
        "name": "KnowYourRep API",
        "version": "1.0.0",
        "status": "ok",
        "docs": "/docs",
    }


@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok"}
