"""drop placeholder variants of 2026/2027

Сид витрины завёл на 2026/2027 заглушки: «Официальные варианты» (ссылки на общую
страницу архива KompEGE) и «Варианты от Яндекса» (ссылки на yandex.ru). Теперь
год наполняет импорт из архива (app.sync_variants) настоящими вариантами, и
заглушки рядом с ними только путают. Вариант, к которому успели залить наш
разбор, не трогаем: его файл лежит в бакете, и убирать такое руками надёжнее.

Revision ID: 0015
Revises: 0014
Create Date: 2026-10-13
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0015"
down_revision: str | None = "0014"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PLACEHOLDERS = (
    "demo-2027",
    "dosrok-2026",
    "egkr-13-12-26",
    "aprobacia-04-03-27",
    "statgrad-01-10-26",
    "osnova-2026",
    "yandex-1",
    "yandex-2",
    "yandex-3",
    "yandex-final",
)


def upgrade() -> None:
    ids = ", ".join(f"'{slug}'" for slug in PLACEHOLDERS)
    op.execute(f"DELETE FROM content_variants WHERE id IN ({ids}) AND video_key IS NULL")


def downgrade() -> None:
    # Заглушки не восстанавливаем: это были данные-примеры, а не схема.
    pass
