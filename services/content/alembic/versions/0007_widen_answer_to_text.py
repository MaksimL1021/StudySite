"""widen content_tasks.answer to text

Revision ID: 0007
Revises: 0006
Create Date: 2026-09-16
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column("content_tasks", "answer", type_=sa.Text(), existing_type=sa.String(length=128))


def downgrade() -> None:
    op.alter_column("content_tasks", "answer", type_=sa.String(length=128), existing_type=sa.Text())
