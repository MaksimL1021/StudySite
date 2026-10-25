"""create content_blocks table

Revision ID: 0013
Revises: 0012
Create Date: 2026-10-12
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0013"
down_revision: str | None = "0012"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "content_blocks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("number", sa.String(length=16), nullable=False),
        sa.Column("gran_slug", sa.String(length=96), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("number", "gran_slug", name="uq_block_title"),
    )
    op.create_index("ix_content_blocks_number", "content_blocks", ["number"])


def downgrade() -> None:
    op.drop_index("ix_content_blocks_number", table_name="content_blocks")
    op.drop_table("content_blocks")
