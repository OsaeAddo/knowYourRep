from datetime import datetime, timezone
from sqlalchemy import (
    Integer, String, Boolean, Float, Text,
    ForeignKey, DateTime, UniqueConstraint, Index
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class Region(Base):
    __tablename__ = "regions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)

    officials: Mapped[list["Official"]] = relationship(back_populates="region")


class Official(Base):
    __tablename__ = "officials"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    assembly: Mapped[str] = mapped_column(String(200), nullable=False)
    assembly_type: Mapped[str] = mapped_column(String(20), nullable=False)  # Metropolitan | Municipal | District
    region_id: Mapped[int] = mapped_column(ForeignKey("regions.id"), nullable=False)
    date_appointed: Mapped[str | None] = mapped_column(String(50))
    photo_url: Mapped[str | None] = mapped_column(String(500))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    region: Mapped["Region"] = relationship(back_populates="officials")
    ratings: Mapped[list["Rating"]] = relationship(back_populates="official", cascade="all, delete-orphan")

    # Cached aggregates — recomputed on each rating submission
    rating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rating_avg_overall: Mapped[float | None] = mapped_column(Float)
    rating_avg_development: Mapped[float | None] = mapped_column(Float)
    rating_avg_visibility: Mapped[float | None] = mapped_column(Float)
    rating_avg_responsiveness: Mapped[float | None] = mapped_column(Float)

    __table_args__ = (
        Index("ix_officials_region_id", "region_id"),
        Index("ix_officials_assembly_type", "assembly_type"),
        Index("ix_officials_is_active", "is_active"),
    )


class Rating(Base):
    __tablename__ = "ratings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    official_id: Mapped[int] = mapped_column(ForeignKey("officials.id", ondelete="CASCADE"), nullable=False)

    # Scores 1–5
    score_overall: Mapped[int] = mapped_column(Integer, nullable=False)
    score_development: Mapped[int | None] = mapped_column(Integer)
    score_visibility: Mapped[int | None] = mapped_column(Integer)
    score_responsiveness: Mapped[int | None] = mapped_column(Integer)

    comment: Mapped[str | None] = mapped_column(Text)
    is_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    flag_reason: Mapped[str | None] = mapped_column(String(200))

    # Anonymous tracking — IP hashed, country stored for analytics
    ip_hash: Mapped[str] = mapped_column(String(64), nullable=False)  # SHA-256 of IP
    country_code: Mapped[str | None] = mapped_column(String(5))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    official: Mapped["Official"] = relationship(back_populates="ratings")

    __table_args__ = (
        # One rating per IP per official (enforced at DB level too)
        UniqueConstraint("official_id", "ip_hash", name="uq_rating_official_ip"),
        Index("ix_ratings_official_id", "official_id"),
        Index("ix_ratings_ip_hash", "ip_hash"),
        Index("ix_ratings_is_flagged", "is_flagged"),
    )
