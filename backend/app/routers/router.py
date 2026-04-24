from fastapi import APIRouter

from app.routers import admin, officials, ratings


api_router = APIRouter()


# Routers
api_router.include_router(officials.router)
api_router.include_router(ratings.router)
api_router.include_router(admin.router)
