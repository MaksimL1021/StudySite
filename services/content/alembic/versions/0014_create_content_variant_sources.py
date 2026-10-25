"""create content_variant_sources table

Память импорта витрины из архива KompEGE (см. app/models/variant_source.py).
Сразу заносит ключи всех уже существующих вариантов, чтобы первый прогон импорта
не завёл дубли тех, что были в витрине до него.

Revision ID: 0014
Revises: 0013
Create Date: 2026-10-13
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0014"
down_revision: str | None = "0013"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "content_variant_sources",
        sa.Column("key", sa.String(length=600), primary_key=True),
        sa.Column("variant_id", sa.String(length=64), nullable=True),
        sa.Column("seen_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.execute(
        """
        INSERT INTO content_variant_sources (key, variant_id)
        SELECT DISTINCT ON (key) key, id FROM (
            SELECT CASE
                       WHEN source_url ~ 'kim=[0-9]+'
                           THEN 'kim:' || substring(source_url from 'kim=([0-9]+)')
                       ELSE 'url:' || source_url
                   END AS key,
                   id
            FROM content_variants
        ) AS s
        ORDER BY key, id
        """
    )


def downgrade() -> None:
    op.drop_table("content_variant_sources")
