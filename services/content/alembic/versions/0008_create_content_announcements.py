"""create content_announcements table

Revision ID: 0008
Revises: 0007
Create Date: 2026-09-21
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "content_announcements",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("course_id", sa.String(length=64), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("author_id", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_content_announcements_course_id", "content_announcements", ["course_id"])


def downgrade() -> None:
    op.drop_index("ix_content_announcements_course_id", table_name="content_announcements")
    op.drop_table("content_announcements")
