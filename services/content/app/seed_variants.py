"""Сид витрины «Варианты» (content_variants): год → раздел → вариант.

Витрина правится из админки и пополняется импортом из архива KompEGE, то есть
живёт в боевой базе. Чтобы у разработчика на машине она выглядела как на проде,
сид ездит рядом с картинками: объект ``_seed/content_variants.json`` в бакете.

    python -m app.seed_variants --dump    # автор на проде: выгрузить таблицу в бакет
    python -m app.seed_variants           # старт: залить, ЕСЛИ таблица пуста
    python -m app.seed_variants --force   # привести таблицу к сиду (локально)

Если объекта в бакете ещё нет, сид берётся из `app/data/variants_seed.json` —
первоначальный перенос витрины из кода фронта.

Ключ файла разбора (``video_key``) в сид едет, но при заливке остаётся только
если сам файл в бакете есть: локальная копия контента видео не тянет (это
десятки гигабайт), а ключ без файла дал бы ученику плеер с битой ссылкой вместо
честной пунктирной рамки «разбора пока нет».
"""

import argparse
import asyncio
import json

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.core.storage import object_exists, put_object_bytes
from app.db.session import get_sessionmaker
from app.models.variant import ContentVariant
from app.repositories.variant import VariantRepository
from app.seeds import SEED_FILES, load_seed_rows

SEED_KEY = "_seed/content_variants.json"
FIELDS = ("id", "year", "section", "name", "source_url", "timecodes", "position", "video_key")


async def dump() -> int:
    """Выгрузить таблицу в бакет. Возвращает число вариантов."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        variants = (await session.execute(select(ContentVariant))).scalars().all()
    rows = [{f: getattr(v, f) for f in FIELDS} for v in variants]
    rows.sort(key=lambda r: (r["year"], r["position"], r["id"]))
    payload = (json.dumps(rows, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    put_object_bytes(SEED_KEY, payload, settings, "application/json")
    print(f"выгружено вариантов в {settings.s3_bucket}/{SEED_KEY}: {len(rows)}")
    return len(rows)


async def seed(*, force: bool = False) -> tuple[int, str]:
    """Залить варианты. Без ``force`` не трогает непустую таблицу."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = VariantRepository(session)
        existing = await repo.count()
        if existing and not force:
            return 0, f"content_variants уже наполнена ({existing}), сид пропущен"
        rows, source = load_seed_rows(SEED_KEY, SEED_FILES / "variants_seed.json", settings)
        if rows is None:
            return 0, f"сид вариантов не найден ни в бакете ({SEED_KEY}), ни в git"
        # force означает «как на проде», поэтому таблица заменяется целиком.
        if existing:
            await session.execute(delete(ContentVariant))
        dropped = 0
        for row in rows:
            values = {f: row.get(f) for f in FIELDS}
            key = values.get("video_key")
            if key and not object_exists(str(key), settings):
                values["video_key"] = None
                dropped += 1
            await repo.add(ContentVariant(**values))
        await session.commit()
        note = f"варианты залиты ({source})"
        if dropped:
            note += f"; разборов без файла в бакете: {dropped}, показываем как «разбора нет»"
        return len(rows), note


def main() -> None:
    parser = argparse.ArgumentParser(description="Сид витрины «Варианты» (content_variants)")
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
