"""Сид названий работ (content_blocks): КР/ДЗ и их человекочитаемые темы.

Названия правятся из админки, то есть живут в боевой базе, а не в коде. Чтобы у
разработчика на машине экраны выглядели как на проде, сид ездит рядом с
картинками: объект ``_seed/content_blocks.json`` в том же бакете, что и сид задач.

    python -m app.seed_blocks --dump    # автор на проде: выгрузить таблицу в бакет
    python -m app.seed_blocks           # старт: залить, ЕСЛИ таблица пуста
    python -m app.seed_blocks --force   # привести таблицу к сиду (локально)

Если объекта в бакете ещё нет, сид берётся из `app/data/blocks_seed.json` — это
первоначальный перенос тем из кода фронта (`lib/plan-data.ts`, таблица THEMES).
Там названия висели на ПОЗИЦИИ работы, и с реальными слагами это разъехалось: у
№24 блоки сортируются `slidingwindow, линпр, мду, регулярки1, регулярки2, сплиты`,
а темы были перечислены иначе. Поэтому и в сиде, и в базе название висит на слаге.

Названия публичные (их видит ученик на карточке работы), секретов в них нет.
"""

import argparse
import asyncio
import json

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.core.storage import put_object_bytes
from app.db.session import get_sessionmaker
from app.models.block import ContentBlock
from app.repositories.block import ContentBlockRepository
from app.seeds import SEED_FILES, load_seed_rows

SEED_KEY = "_seed/content_blocks.json"
FIELDS = ("number", "gran_slug", "title")


async def dump() -> int:
    """Выгрузить таблицу в бакет. Возвращает число названий."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        blocks = (await session.execute(select(ContentBlock))).scalars().all()
    rows = [{f: getattr(b, f) for f in FIELDS} for b in blocks]
    rows.sort(key=lambda r: (r["number"], r["gran_slug"]))
    payload = (json.dumps(rows, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    put_object_bytes(SEED_KEY, payload, settings, "application/json")
    print(f"выгружено названий работ в {settings.s3_bucket}/{SEED_KEY}: {len(rows)}")
    return len(rows)


async def seed(*, force: bool = False) -> tuple[int, str]:
    """Залить названия. Без ``force`` не трогает непустую таблицу."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = ContentBlockRepository(session)
        existing = await repo.count()
        if existing and not force:
            return 0, f"content_blocks уже наполнена ({existing}), сид пропущен"
        rows, source = load_seed_rows(SEED_KEY, SEED_FILES / "blocks_seed.json", settings)
        if rows is None:
            return 0, f"сид названий работ не найден ни в бакете ({SEED_KEY}), ни в git"
        # force означает «как на проде», поэтому таблица заменяется целиком:
        # иначе работа, переименованная локально, пережила бы обновление сида.
        if existing:
            await session.execute(delete(ContentBlock))
        for row in rows:
            await repo.add(ContentBlock(**{f: row[f] for f in FIELDS}))
        await session.commit()
        return len(rows), f"названия работ залиты ({source})"


def main() -> None:
    parser = argparse.ArgumentParser(description="Сид названий работ (content_blocks)")
    parser.add_argument("--dump", action="store_true", help="выгрузить таблицу в бакет (автор)")
    parser.add_argument("--force", action="store_true", help="заменить таблицу сидом")
    args = parser.parse_args()
    if args.dump:
        asyncio.run(dump())
        return
    count, note = asyncio.run(seed(force=args.force))
    print(note if not count else f"{note}: {count}")


if __name__ == "__main__":
    main()
