from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
import logging
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import get_engine, Base, get_session_factory
from app.core.limiter import limiter
from app.core.metrics import APP_INFO
from app.middleware.performance import PerformanceMiddleware
from app.middleware.prometheus_metrics import PrometheusMiddleware
from app.middleware.query_tracker import setup_query_tracking

from app.routers.metrics import router as metrics_router
from app.routers.router import api_router

settings = get_settings()

# Enable debug logging
logging.basicConfig(
    # filename='myapp.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def validate_runtime_config(settings) -> None:
    """Fail fast on unsafe production configuration and warn on risky defaults."""
    if settings.environment != "development":
        if not settings.ipinfo_token:
            raise RuntimeError(
                "IPINFO_TOKEN must be set when ENVIRONMENT is not 'development'. "
                "The Ghana-only geo-gate cannot work reliably without it."
            )
        if not settings.trusted_proxy_list:
            logger.warning(
                "TRUSTED_PROXIES is empty. If this app runs behind a reverse proxy "
                "or CDN, every client will resolve to the proxy IP, which breaks "
                "rate limiting and duplicate-rating detection. Set the platform's "
                "proxy IPs/CIDRs."
            )
    else:
        logger.info(
            "ENVIRONMENT=development: the Ghana-only geo-gate is bypassed for all requests."
        )


# Add specific logging for CORS
logging.getLogger("fastapi.middleware.cors").setLevel(logging.DEBUG)

# Create tables on startup if they don't exist
@asynccontextmanager
async def lifespan(app: FastAPI):
    validate_runtime_config(get_settings())

    setup_query_tracking(get_engine()) #Attach slow-query hooks to the DB engine

    # Warm up the connection pool at startup
    async with get_session_factory()() as session:
        await session.execute(text("SELECT 1"))
        logger.info("Connection pool warmed")
    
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

# ── Middleware (order matters — outermost runs first)
app.add_middleware(PrometheusMiddleware)
app.add_middleware(PerformanceMiddleware)           # times every request
# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add a middleware to log requests for debugging
@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.debug(f"Incoming request: {request.method} {request.url}")
    logger.debug(f"Origin header: {request.headers.get('origin', 'No origin')}")
    response = await call_next(request)
    logger.debug(f"Response headers: {dict(response.headers)}")
    return response


# Routers
api_router.include_router(metrics_router)
app.include_router(api_router, prefix="/api/v1")

# Set version metric once
APP_INFO.labels(version="1.0.0").set(1)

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
