"""create progress_flags table

Revision ID: 0001
Revises:
Create Date: 2026-08-07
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
        "progress_flags",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("course_id", sa.String(length=64), nullable=False),
        sa.Column("namespace", sa.String(length=32), nullable=False),
        sa.Column("item_id", sa.String(length=128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint(
            "user_id", "course_id", "namespace", "item_id", name="uq_progress_marker"
        ),
    )
    op.create_index("ix_progress_flags_user_id", "progress_flags", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_progress_flags_user_id", table_name="progress_flags")
    op.drop_table("progress_flags")
