"""add file_key to content_tasks

Revision ID: 0005
Revises: 0004
Create Date: 2026-09-16
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("content_tasks", sa.Column("file_key", sa.String(length=256), nullable=True))


def downgrade() -> None:
    op.drop_column("content_tasks", "file_key")
