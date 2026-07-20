from fastapi import APIRouter

from app.routers import admin, officials, ratings, performance


api_router = APIRouter()


# Routers
api_router.include_router(officials.router)
api_router.include_router(ratings.router)
api_router.include_router(admin.router)
api_router.include_router(performance.router)