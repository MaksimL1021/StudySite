"""video file instead of external url

Revision ID: 0011
Revises: 0010
Create Date: 2026-09-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Разборы теперь лежат у нас, а не на чужом плеере: вместо ссылки ключ объекта
    # в хранилище. Таблица пустая (ни одного разбора ещё не завели), поэтому колонку
    # можно сразу сделать обязательной.
    op.drop_column("content_videos", "url")
    op.add_column("content_videos", sa.Column("file_key", sa.String(length=256), nullable=False))


def downgrade() -> None:
    op.drop_column("content_videos", "file_key")
    op.add_column("content_videos", sa.Column("url", sa.String(length=500), nullable=False))
