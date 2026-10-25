"""add video_key to content_variants

Revision ID: 0012
Revises: 0011
Create Date: 2026-10-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0012"
down_revision: str | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Разбор варианта теперь такой же, как разбор работы: файл лежит у нас, в базе
    # ключ объекта. Колонка необязательная — разбор снят не для каждого варианта,
    # и у залитых сидом вариантов его нет.
    op.add_column("content_variants", sa.Column("video_key", sa.String(length=256), nullable=True))


def downgrade() -> None:
    op.drop_column("content_variants", "video_key")
