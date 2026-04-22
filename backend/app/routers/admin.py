from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update, delete
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import verify_admin
from app.models.models import Official, Rating, Region
from app.schemas.schemas import (
    MessageOut,
    OfficialCreate,
    OfficialDetail,
    OfficialUpdate,
    PaginatedRatings,
    RatingFlagUpdate,
    RatingOut,
)

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(verify_admin)],
)


# ── Officials ─────────────────────────────────────────────────────────────────

@router.post("/officials", response_model=OfficialDetail, status_code=status.HTTP_201_CREATED)
async def create_official(payload: OfficialCreate, db: AsyncSession = Depends(get_db)):
    region = (await db.execute(select(Region).where(Region.id == payload.region_id))).scalar_one_or_none()
    if not region:
        raise HTTPException(status_code=400, detail="Region not found")

    official = Official(**payload.model_dump())
    db.add(official)
    await db.flush()
    await db.refresh(official, ["region"])
    return OfficialDetail.model_validate(official)


@router.patch("/officials/{official_id}", response_model=OfficialDetail)
async def update_official(
    official_id: int,
    payload: OfficialUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Official).options(selectinload(Official.region)).where(Official.id == official_id)
    )
    official = result.scalar_one_or_none()
    if not official:
        raise HTTPException(status_code=404, detail="Official not found")

    updates = payload.model_dump(exclude_unset=True)
    if "region_id" in updates:
        region = (await db.execute(select(Region).where(Region.id == updates["region_id"]))).scalar_one_or_none()
        if not region:
            raise HTTPException(status_code=400, detail="Region not found")

    for field, value in updates.items():
        setattr(official, field, value)

    await db.flush()
    await db.refresh(official, ["region"])
    return OfficialDetail.model_validate(official)


@router.delete("/officials/{official_id}", response_model=MessageOut)
async def delete_official(official_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Official).where(Official.id == official_id))
    official = result.scalar_one_or_none()
    if not official:
        raise HTTPException(status_code=404, detail="Official not found")
    await db.delete(official)
    return MessageOut(message=f"Official {official_id} deleted")


# ── Ratings moderation ────────────────────────────────────────────────────────

@router.get("/ratings/flagged", response_model=PaginatedRatings)
async def list_flagged_ratings(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    base = select(Rating).where(Rating.is_flagged == True)
    total = (await db.execute(select(func.count()).select_from(base.subquery()))).scalar_one()
    ratings = (
        await db.execute(
            base.order_by(Rating.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).scalars().all()

    return PaginatedRatings(
        total=total, page=page, page_size=page_size,
        results=[RatingOut.model_validate(r) for r in ratings],
    )


@router.patch("/ratings/{rating_id}/flag", response_model=RatingOut)
async def flag_rating(
    rating_id: int,
    payload: RatingFlagUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Rating).where(Rating.id == rating_id))
    rating = result.scalar_one_or_none()
    if not rating:
        raise HTTPException(status_code=404, detail="Rating not found")

    rating.is_flagged = payload.is_flagged
    rating.flag_reason = payload.flag_reason
    await db.flush()

    # Recompute aggregates after flag change
    agg = (
        await db.execute(
            select(
                func.count(Rating.id),
                func.avg(Rating.score_overall),
                func.avg(Rating.score_development),
                func.avg(Rating.score_visibility),
                func.avg(Rating.score_responsiveness),
            ).where(Rating.official_id == rating.official_id, Rating.is_flagged == False)
        )
    ).one()

    await db.execute(
        update(Official)
        .where(Official.id == rating.official_id)
        .values(
            rating_count=agg[0] or 0,
            rating_avg_overall=round(float(agg[1]), 2) if agg[1] else None,
            rating_avg_development=round(float(agg[2]), 2) if agg[2] else None,
            rating_avg_visibility=round(float(agg[3]), 2) if agg[3] else None,
            rating_avg_responsiveness=round(float(agg[4]), 2) if agg[4] else None,
        )
    )

    await db.refresh(rating)
    return RatingOut.model_validate(rating)


@router.delete("/ratings/{rating_id}", response_model=MessageOut)
async def delete_rating(rating_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Rating).where(Rating.id == rating_id))
    rating = result.scalar_one_or_none()
    if not rating:
        raise HTTPException(status_code=404, detail="Rating not found")
    official_id = rating.official_id
    await db.delete(rating)
    await db.flush()

    # Recompute aggregates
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

    return MessageOut(message=f"Rating {rating_id} deleted")


# ── Regions ───────────────────────────────────────────────────────────────────

@router.get("/regions", response_model=list[dict])
async def list_all_regions(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Region).order_by(Region.name))).scalars().all()
    return [{"id": r.id, "name": r.name} for r in rows]


@router.post("/regions", response_model=dict, status_code=201)
async def create_region(name: str, db: AsyncSession = Depends(get_db)):
    region = Region(name=name)
    db.add(region)
    await db.flush()
    return {"id": region.id, "name": region.name}
