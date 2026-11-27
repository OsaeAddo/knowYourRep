from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.core.limiter import limiter
from app.core.security import get_client_ip, hash_ip, require_ghana_ip
from app.core.config import get_settings
from app.core.cache import cache
from app.models.models import Official, Rating
from app.schemas.schemas import (
    MessageOut, PaginatedRatings, RatingCreate, RatingOut
)

router = APIRouter(prefix="/officials/{official_id}/ratings", tags=["ratings"])


async def _get_active_official(official_id: int, db: AsyncSession) -> Official:
    result = await db.execute(
        select(Official).where(Official.id == official_id, Official.is_active == True)
    )
    official = result.scalar_one_or_none()
    if not official:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Official not found")
    return official


async def _recompute_aggregates(official_id: int, db: AsyncSession) -> None:
    agg = (
        await db.execute(
            select(
                func.count(Rating.id),
                func.avg(Rating.score_overall),
                func.avg(Rating.score_development),
                func.avg(Rating.score_visibility),
                func.avg(Rating.score_responsiveness),
            ).where(Rating.official_id == official_id, Rating.is_flagged == False)
        )
    ).one()

    await db.execute(
        update(Official)
        .where(Official.id == official_id)
        .values(
            rating_count=agg[0] or 0,
            rating_avg_overall=round(float(agg[1]), 2) if agg[1] else None,
            rating_avg_development=round(float(agg[2]), 2) if agg[2] else None,
            rating_avg_visibility=round(float(agg[3]), 2) if agg[3] else None,
            rating_avg_responsiveness=round(float(agg[4]), 2) if agg[4] else None,
        )
    )


@router.post("", response_model=RatingOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(
    lambda: (
        f"{get_settings().rate_limit_max}/{get_settings().rate_limit_window}seconds"
    )
)
async def submit_rating(
    official_id: int,
    payload: RatingCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    country_code: str = Depends(require_ghana_ip),
):
    official = await _get_active_official(official_id, db)

    ip = get_client_ip(request)
    ip_hash = hash_ip(ip)

    existing = (
        await db.execute(
            select(Rating.id).where(
                Rating.official_id == official_id,
                Rating.ip_hash == ip_hash,
            )
        )
    ).scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already rated this official.",
        )

    rating = Rating(
        official_id=official.id,
        score_overall=payload.score_overall,
        score_development=payload.score_development,
        score_visibility=payload.score_visibility,
        score_responsiveness=payload.score_responsiveness,
        comment=payload.comment,
        ip_hash=ip_hash,
        country_code=country_code,
    )
    db.add(rating)
    try:
        await db.flush()
    except IntegrityError:
        # Lost the race against the UNIQUE(official_id, ip_hash) constraint.
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already rated this official.",
        )
    await _recompute_aggregates(official_id, db)
    await db.refresh(rating)

    # Invalidate cached data that includes this official's score
    cache.delete("officials:stats")
    cache.delete(f"officials:detail:{official_id}")
    cache.delete_prefix("officials:list:")  # all directory pages

    return RatingOut.model_validate(rating)


@router.get("", response_model=PaginatedRatings)
async def list_ratings(
    official_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    await _get_active_official(official_id, db)

    base = select(Rating).where(
        Rating.official_id == official_id,
        Rating.is_flagged == False,
    )

    total = (
        await db.execute(select(func.count()).select_from(base.subquery()))
    ).scalar_one()

    ratings = (
        await db.execute(
            base.order_by(Rating.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).scalars().all()

    return PaginatedRatings(
        total=total,
        page=page,
        page_size=page_size,
        results=[RatingOut.model_validate(r) for r in ratings],
    )
