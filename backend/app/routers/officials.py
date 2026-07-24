import logging
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, text
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.cache import cache
from app.models.models import Official, Region, Rating
from app.schemas.schemas import OfficialDetail, OfficialSummary, PaginatedOfficials, StatsOut

router = APIRouter(prefix="/officials", tags=["officials"])

logging.basicConfig(
    # filename='myapp.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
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
    cache_key = f"officials:list:{page}:{page_size}:{region}:{assembly_type}:{search}:{sort_by}"
    hit = cache.get(cache_key)
    if hit is not None:
        return hit

    # Build filter conditions once
    conditions = [Official.is_active == True]
    joins = []

    if region:
        joins.append(Region)
        conditions.append(func.lower(Region.name) == region.lower())
    if assembly_type:
        conditions.append(Official.assembly_type == assembly_type)
    if search:
        term = f"%{search.lower()}%"
        conditions.append(
            or_(
                func.lower(Official.full_name).like(term),
                func.lower(Official.assembly).like(term),
            )
        )

    # DEDICATED count query (no subquery of all columns)
    count_stmt = select(func.count(Official.id))
    for j in joins:
        count_stmt = count_stmt.join(j)
    count_stmt = count_stmt.where(*conditions)
    total = (await db.execute(count_stmt)).scalar_one()

    # Data query (same filters + selectinload + sorting)
    query = select(Official).options(selectinload(Official.region))
    for j in joins:
        query = query.join(j)
    query = query.where(*conditions)

    if sort_by == "rating":
        query = query.order_by(Official.rating_avg_overall.desc().nulls_last())
    elif sort_by == "rating_count":
        query = query.order_by(Official.rating_count.desc())
    else:
        query = query.order_by(Official.full_name.asc())

    offset = (page - 1) * page_size #Paginate
    officials = (await db.execute(query.offset(offset).limit(page_size))).scalars().all()

    result = PaginatedOfficials(
        total=total,
        page=page,
        page_size=page_size,
        results=[OfficialSummary.model_validate(o) for o in officials],
    )

    cache.set(cache_key, result, ttl_seconds=300) #5min ttl cos directory data changes rarely
    return result

@router.get("/stats", response_model=StatsOut)
async def get_stats(db: AsyncSession = Depends(get_db)):
    hit = cache.get("officials:stats")
    if hit is not None:
        return hit

    # ONE query with CTEs — replaces 5 round-trips
    result = await db.execute(text("""
        WITH 
            official_counts AS (
                SELECT 
                    COUNT(*) FILTER (WHERE is_active) AS total_officials,
                    COUNT(*) FILTER (WHERE is_active AND rating_count > 0) AS rated_officials
                FROM officials
            ),
            rating_count AS (
                SELECT COUNT(*) AS total_ratings FROM ratings
            ),
            by_region AS (
                SELECT r.name, COUNT(o.id) AS cnt
                FROM regions r
                JOIN officials o ON o.region_id = r.id
                WHERE o.is_active
                GROUP BY r.name
                ORDER BY r.name
            ),
            by_type AS (
                SELECT assembly_type, COUNT(id) AS cnt
                FROM officials
                WHERE is_active
                GROUP BY assembly_type
            )
        SELECT 
            (SELECT total_officials FROM official_counts),
            (SELECT rated_officials FROM official_counts),
            (SELECT total_ratings FROM rating_count),
            (SELECT jsonb_object_agg(name, cnt) FROM by_region),
            (SELECT jsonb_object_agg(assembly_type, cnt) FROM by_type)
    """))

    row = result.one()
    result = StatsOut(
        total_officials=row[0],
        rated_officials=row[1],
        total_ratings=row[2],
        regions=16,
        by_region=row[3] or {},
        by_assembly_type=row[4] or {},
    )

    cache.set("officials:stats", result, ttl_seconds=300)  
    return result


@router.get("/regions", response_model=list[str])
async def list_regions(db: AsyncSession = Depends(get_db)):
    hit = cache.get("officials:regions")
    if hit is not None:
        return hit

    rows = (await db.execute(select(Region.name).order_by(Region.name))).scalars().all()
    result = list(rows)
    cache.set("officials:regions", result, ttl_seconds=86400)# Regions never change — cache for 1 hour
    return result


@router.get("/{official_id}", response_model=OfficialDetail)
async def get_official(official_id: int, db: AsyncSession = Depends(get_db)):
    cache_key = f"officials:detail:{official_id}"
    hit = cache.get(cache_key)
    if hit is not None:
        return hit

    result = await db.execute(
        select(Official)
        .options(selectinload(Official.region))
        .where(Official.id == official_id)
    )
    official = result.scalar_one_or_none()
    if not official:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Official not found")

    detail = OfficialDetail.model_validate(official)
    cache.set(cache_key, detail, ttl_seconds=60) #rating updates will be visible within 60s
    return detail
