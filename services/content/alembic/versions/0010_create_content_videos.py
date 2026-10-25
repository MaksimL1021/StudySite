"""create content_videos table

Revision ID: 0010
Revises: 0009
Create Date: 2026-09-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "content_videos",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("number", sa.String(length=16), nullable=False),
        sa.Column("gran_slug", sa.String(length=96), nullable=False),
        sa.Column("url", sa.String(length=500), nullable=False),
        sa.Column("timecodes", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("number", "gran_slug", name="uq_video_work"),
    )
    op.create_index("ix_content_videos_number", "content_videos", ["number"])


def downgrade() -> None:
    op.drop_index("ix_content_videos_number", table_name="content_videos")
    op.drop_table("content_videos")
