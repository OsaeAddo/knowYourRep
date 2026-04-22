from fastapi import APIRouter

from app.routers import admin, officials, ratings


api_router = APIRouter()


# Routers
api_router.include_router(officials.router, prefix="/api/v1")
api_router.include_router(ratings.router, prefix="/api/v1")
api_router.include_router(admin.router, prefix="/api/v1")
