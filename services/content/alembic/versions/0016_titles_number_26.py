"""titles of number 26 works

Работы №26 (по четыре КР и ДЗ) шли без названий и различались только цифрой.
Названия подобраны по задачам: на каждую задачу работы по слову, общему для
классной и домашней (сюжеты в них разные, приём решения один). Пара `крN` и
`дзN` получает одно название, как у №7, 10, 15 и 27.

Названия живут в боевой базе и обычно правятся из админки; здесь они ставятся
один раз миграцией, чтобы не вписывать восемь полей руками. Дальше их можно
спокойно править в админке: миграция повторно не запускается.

Revision ID: 0016
Revises: 0015
Create Date: 2026-10-14
"""

import uuid
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0016"
down_revision: str | None = "0015"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

NUMBER = "26"
TITLES = {
    "1": "Матрёшка, номера подряд, ряды, закупка",
    "2": "Погрузка, мероприятия, окна",
    "3": "Баллы, два показателя, места в зале",
    "4": "Отбор, рейтинг, журнал, посещаемость",
}


def upgrade() -> None:
    stmt = sa.text(
        "INSERT INTO content_blocks (id, number, gran_slug, title) "
        "VALUES (:id, :number, :slug, :title) "
        "ON CONFLICT (number, gran_slug) DO UPDATE "
        "SET title = EXCLUDED.title, updated_at = now()"
    )
    bind = op.get_bind()
    for n, title in TITLES.items():
        for face in ("кр", "дз"):
            bind.execute(
                stmt, {"id": uuid.uuid4(), "number": NUMBER, "slug": f"{face}{n}", "title": title}
            )


def downgrade() -> None:
    slugs = [f"{face}{n}" for n in TITLES for face in ("кр", "дз")]
    op.get_bind().execute(
        sa.text("DELETE FROM content_blocks WHERE number = :number AND gran_slug = ANY(:slugs)"),
        {"number": NUMBER, "slugs": slugs},
    )
