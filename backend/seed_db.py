"""
seed_db.py — Run once to populate the database with regions and MMDCEs.

Usage:
    python seed_db.py

Requires DATABASE_URL in .env and an empty (or freshly migrated) database.
"""

import asyncio
import csv
import os
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import text

# Must run from the project root
import sys
sys.path.insert(0, str(Path(__file__).parent))

from app.core.config import get_settings
from app.models.models import Base, Region, Official

settings = get_settings()
engine = create_async_engine(settings.database_url, echo=False)
AsyncSession = async_sessionmaker(engine, expire_on_commit=False)

REGIONS = [
    "Ahafo", "Ashanti", "Bono", "Bono East", "Central", "Eastern",
    "Greater Accra", "North East", "Northern", "Oti", "Savannah",
    "Upper East", "Upper West", "Volta", "Western", "Western North",
]

CSV_PATH = Path(__file__).parent / "knowyourrep_mmdces.csv"


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSession() as session:
        async with session.begin():
            # Insert regions
            region_map = {}
            for name in REGIONS:
                existing = await session.execute(
                    text("SELECT id FROM regions WHERE name = :name"), {"name": name}
                )
                row = existing.fetchone()
                if row:
                    region_map[name] = row[0]
                    print(f"  Region already exists: {name}")
                else:
                    region = Region(name=name)
                    session.add(region)
                    await session.flush()
                    region_map[name] = region.id
                    print(f"  Created region: {name} (id={region.id})")

            # Insert officials from CSV
            if not CSV_PATH.exists():
                print(f"CSV not found at {CSV_PATH}. Copy knowyourrep_mmdces.csv here first.")
                return

            with open(CSV_PATH, encoding="utf-8") as f:
                reader = csv.DictReader(f)
                count = 0
                skipped = 0
                for row in reader:
                    existing = await session.execute(
                        text("SELECT id FROM officials WHERE id = :id"), {"id": int(row["id"])}
                    )
                    if existing.fetchone():
                        skipped += 1
                        continue

                    region_id = region_map.get(row["region"])
                    if not region_id:
                        print(f"  WARNING: Unknown region '{row['region']}' for {row['full_name']}")
                        continue

                    official = Official(
                        id=int(row["id"]),
                        full_name=row["full_name"],
                        title=row["title"],
                        assembly=row["assembly"],
                        assembly_type=row["assembly_type"],
                        region_id=region_id,
                        date_appointed=row["date_appointed"] or None,
                        photo_url=row["photo_url"] or None,
                        is_active=row["is_active"].lower() == "true",
                        notes=row["notes"] or None,
                    )
                    session.add(official)
                    count += 1

                print(f"\nInserted {count} officials ({skipped} already existed)")

    await engine.dispose()
    print("\nSeed complete.")


if __name__ == "__main__":
    asyncio.run(seed())
