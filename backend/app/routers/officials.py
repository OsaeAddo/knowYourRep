from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
import logging

from app.core.database import get_db
from app.models.models import Official, Region, Rating
from app.schemas.schemas import OfficialDetail, OfficialSummary, PaginatedOfficials, StatsOut

router = APIRouter(prefix="/officials", tags=["officials"])

logger = logging.getLogger(__name__)

@router.get("", response_model=PaginatedOfficials)
async def list_officials(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    region: str | None = Query(None, description="Filter by region name"),
    assembly_type: str | None = Query(None, description="Metropolitan | Municipal | District"),
    search: str | None = Query(None, description="Search by name or assembly"),
    sort_by: str = Query("name", description="name | rating | rating_count"),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Official)
        .options(selectinload(Official.region))
        .where(Official.is_active == True)
    )

    if region:
        query = query.join(Region).where(
            func.lower(Region.name) == region.lower()
        )
    if assembly_type:
        query = query.where(Official.assembly_type == assembly_type)
    if search:
        term = f"%{search.lower()}%"
        query = query.where(
            or_(
                func.lower(Official.full_name).like(term),
                func.lower(Official.assembly).like(term),
            )
        )

    # Sorting
    if sort_by == "rating":
        query = query.order_by(Official.rating_avg_overall.desc().nulls_last())
    elif sort_by == "rating_count":
        query = query.order_by(Official.rating_count.desc())
    else:
        query = query.order_by(Official.full_name.asc())

    # Total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar_one()

    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)
    officials = (await db.execute(query)).scalars().all()

    return PaginatedOfficials(
        total=total,
        page=page,
        page_size=page_size,
        results=[OfficialSummary.model_validate(o) for o in officials],
    )


@router.get("/stats", response_model=StatsOut)
async def get_stats(db: AsyncSession = Depends(get_db)):
    total_officials = (
        await db.execute(select(func.count(Official.id)).where(Official.is_active == True))
    ).scalar_one()

    total_ratings = (
        await db.execute(select(func.count(Rating.id)))
    ).scalar_one()

    rated_officials = (
        await db.execute(
            select(func.count(Official.id)).where(
                Official.is_active == True, Official.rating_count > 0
            )
        )
    ).scalar_one()

    region_counts_rows = (
        await db.execute(
            select(Region.name, func.count(Official.id))
            .join(Official, Official.region_id == Region.id)
            .where(Official.is_active == True)
            .group_by(Region.name)
            .order_by(Region.name)
        )
    ).all()

    type_counts_rows = (
        await db.execute(
            select(Official.assembly_type, func.count(Official.id))
            .where(Official.is_active == True)
            .group_by(Official.assembly_type)
        )
    ).all()

    return StatsOut(
        total_officials=total_officials,
        total_ratings=total_ratings,
        rated_officials=rated_officials,
        regions=16,
        by_region={row[0]: row[1] for row in region_counts_rows},
        by_assembly_type={row[0]: row[1] for row in type_counts_rows},
    )


@router.get("/regions", response_model=list[str])
async def list_regions(db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Region.name).order_by(Region.name))).scalars().all()
    return rows


@router.get("/{official_id}", response_model=OfficialDetail)
async def get_official(official_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Official)
        .options(selectinload(Official.region))
        .where(Official.id == official_id)
    )
    official = result.scalar_one_or_none()
    if not official:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Official not found")
    return OfficialDetail.model_validate(official)
