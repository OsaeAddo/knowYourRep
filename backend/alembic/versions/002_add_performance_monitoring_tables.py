"""add performance monitoring tables

Revision ID: 002
Revises: 001
Create Date: 2026-04-22
"""
from alembic import op
import sqlalchemy as sa

revision    = "002"
down_revision = "367fe7d0301e"   # your initial schema revision ID
branch_labels = None
depends_on    = None


def upgrade() -> None:
    # ── request_logs ──────────────────────────────────────────────────────
    # One row per HTTP request. Kept for 90 days then pruned by a cron job.
    op.create_table(
        "request_logs",
        sa.Column("id",           sa.String(36),  primary_key=True),
        sa.Column("path",         sa.String(200),  nullable=False),
        sa.Column("method",       sa.String(10),   nullable=False),
        sa.Column("status_code",  sa.Integer(),    nullable=False),
        sa.Column("duration_ms",  sa.Float(),      nullable=False),
        sa.Column("country_code", sa.String(5),    nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_request_logs_path",       "request_logs", ["path"])
    op.create_index("ix_request_logs_created_at", "request_logs", ["created_at"])
    op.create_index("ix_request_logs_status",     "request_logs", ["status_code"])

    # ── slow_query_logs ───────────────────────────────────────────────────
    op.create_table(
        "slow_query_logs",
        sa.Column("id",          sa.String(36),  primary_key=True),
        sa.Column("statement",   sa.Text(),       nullable=False),
        sa.Column("duration_ms", sa.Float(),      nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_slow_query_logs_created_at", "slow_query_logs", ["created_at"])


def downgrade() -> None:
    op.drop_table("slow_query_logs")
    op.drop_table("request_logs")
