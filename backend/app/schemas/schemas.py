from datetime import datetime
from pydantic import BaseModel, Field, field_validator
from typing import Optional


# ── Region ────────────────────────────────────────────────────────────────────

class RegionOut(BaseModel):
    id: int
    name: str

    model_config = {"from_attributes": True}


# ── Official ───────────────────────────────────────────────────────────────────

class OfficialSummary(BaseModel):
    """Lightweight card view for directory listing."""
    id: int
    full_name: str
    title: str
    assembly: str
    assembly_type: str
    region: RegionOut
    photo_url: Optional[str]
    is_active: bool
    rating_count: int
    rating_avg_overall: Optional[float]

    model_config = {"from_attributes": True}


class OfficialDetail(OfficialSummary):
    """Full profile view."""
    date_appointed: Optional[str]
    notes: Optional[str]
    rating_avg_development: Optional[float]
    rating_avg_visibility: Optional[float]
    rating_avg_responsiveness: Optional[float]
    created_at: datetime
    updated_at: datetime


class OfficialCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=200)
    title: str = Field(..., min_length=2, max_length=100)
    assembly: str = Field(..., min_length=2, max_length=200)
    assembly_type: str = Field(..., pattern="^(Metropolitan|Municipal|District)$")
    region_id: int
    date_appointed: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    is_active: bool = True
    notes: Optional[str] = None


class OfficialUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=200)
    title: Optional[str] = Field(None, min_length=2, max_length=100)
    assembly: Optional[str] = Field(None, min_length=2, max_length=200)
    assembly_type: Optional[str] = Field(None, pattern="^(Metropolitan|Municipal|District)$")
    region_id: Optional[int] = None
    date_appointed: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None
    notes: Optional[str] = None


# ── Rating ────────────────────────────────────────────────────────────────────

class RatingCreate(BaseModel):
    score_overall: int = Field(..., ge=1, le=5)
    score_development: Optional[int] = Field(None, ge=1, le=5)
    score_visibility: Optional[int] = Field(None, ge=1, le=5)
    score_responsiveness: Optional[int] = Field(None, ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1000)

    @field_validator("comment")
    @classmethod
    def strip_comment(cls, v):
        return v.strip() if v else None


class RatingOut(BaseModel):
    id: int
    official_id: int
    score_overall: int
    score_development: Optional[int]
    score_visibility: Optional[int]
    score_responsiveness: Optional[int]
    comment: Optional[str]
    is_flagged: bool
    country_code: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class RatingFlagUpdate(BaseModel):
    is_flagged: bool
    flag_reason: Optional[str] = Field(None, max_length=200)


# ── Pagination ────────────────────────────────────────────────────────────────

class PaginatedOfficials(BaseModel):
    total: int
    page: int
    page_size: int
    results: list[OfficialSummary]


class PaginatedRatings(BaseModel):
    total: int
    page: int
    page_size: int
    results: list[RatingOut]


# ── Misc ──────────────────────────────────────────────────────────────────────

class MessageOut(BaseModel):
    message: str


class StatsOut(BaseModel):
    total_officials: int
    total_ratings: int
    rated_officials: int
    regions: int
    by_region: dict[str, int]
    by_assembly_type: dict[str, int]
