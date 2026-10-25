"""create content_tasks table

Revision ID: 0001
Revises:
Create Date: 2026-08-16
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "content_tasks",
        sa.Column("id", sa.String(length=256), primary_key=True),
        sa.Column("number", sa.String(length=16), nullable=False),
        sa.Column("gran_slug", sa.String(length=96), nullable=False),
        sa.Column("subnumber", sa.Integer(), nullable=False),
        sa.Column("face", sa.String(length=8), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_content_tasks_number", "content_tasks", ["number"])


def downgrade() -> None:
    op.drop_index("ix_content_tasks_number", table_name="content_tasks")
    op.drop_table("content_tasks")
