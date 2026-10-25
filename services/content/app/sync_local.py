"""Привести локальный контент к боевому. Работает у РАЗРАБОТЧИКА, не на проде.

Копирует объекты с боевого MinIO (картинки задач и приложенные файлы) и заливает
в локальную базу слепок контента из бакета: задачи, названия работ, витрина
вариантов.

    # вручную, когда захотелось свежего
    docker compose -f docker-compose.local.yml exec content python -m app.sync_local
    # на старте контейнера (так стоит в docker-compose.local.yml)
    python -m app.sync_local --auto

Таблицы контента ЗАМЕНЯЮТСЯ целиком: смысл команды в том, чтобы экраны выглядели
как на проде, поэтому локальные правки контента (переименованная работа, свой
вариант) не переживут запуск. Пользователи, покупки и прогресс не трогаются
вовсе: это своя локальная песочница, и у разработчика она своя.

Видео-разборы не тянутся (десятки гигабайт на полный курс): работа и вариант без
файла покажут пунктирную рамку «разбора пока нет». Нужны — `--with-videos`.

Режим `--auto` отличается тем, что НЕ перезаливает базу на каждый подъём стека:
он сверяет отпечаток слепка в бакете с отметкой о последней заливке и трогает
таблицы, только если автор выложил новый слепок. И он никогда не роняет старт
сервиса: нет интернета, нет кредов, пустой бакет — сервис всё равно поднимется
на том, что уже есть в базе.

Боевой базе эта команда ничего не делает: она только читает бакет. Слепок в
бакете обновляет прод сам, раз в сутки (`app.dump_seeds --every`).
"""

import argparse
import asyncio
import json
import os

from sqlalchemy import func, select

from app import seed_blocks, seed_content, seed_variants
from app.core.config import Settings, get_settings
from app.core.storage import get_object_bytes, object_tag, put_object_bytes
from app.db.session import get_sessionmaker
from app.models.block import ContentBlock
from app.models.task import ContentTask
from app.models.variant import ContentVariant
from app.pull_content import copy_content

SEED_KEYS = (seed_content.SEED_KEY, seed_blocks.SEED_KEY, seed_variants.SEED_KEY)
# Отметка о том, какой слепок уже залит. Живёт только в локальном бакете: наружу
# копирование идёт в одну сторону (прод → локально), так что проду её не видно.
MARKER_KEY = "_local/applied_seed.json"


def snapshot_tag(settings: Settings) -> str | None:
    """Отпечаток слепка (ETag'и трёх сид-объектов); None — слепка в бакете нет."""
    tags = {key: object_tag(key, settings) for key in SEED_KEYS}
    if any(tag is None for tag in tags.values()):
        return None
    return json.dumps(tags, sort_keys=True)


async def _tables_filled() -> bool:
    """Есть ли в базе контент (все три таблицы непустые)."""
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        for model in (ContentTask, ContentBlock, ContentVariant):
            count = (await session.execute(select(func.count()).select_from(model))).scalar_one()
            if not count:
                return False
    return True


async def reseed() -> None:
    """Перезалить все три таблицы контента из слепка в бакете."""
    tasks = await seed_content.seed(force=True)
    print(f"задач: {tasks}")
    count, note = await seed_blocks.seed(force=True)
    print(f"{note}: {count}" if count else note)
    count, note = await seed_variants.seed(force=True)
    print(f"{note}: {count}" if count else note)


async def seed_if_empty() -> None:
    """Залить то, что есть (бакет или запасные файлы в git), не трогая непустое."""
    await seed_content.seed()
    count, note = await seed_blocks.seed()
    print(f"{note}: {count}" if count else note)
    count, note = await seed_variants.seed()
    print(f"{note}: {count}" if count else note)


def have_prod_creds() -> bool:
    """Заданы ли креды боевого MinIO: без них копировать нечего и неоткуда."""
    return all(
        os.environ.get(name)
        for name in ("PROD_S3_ENDPOINT", "PROD_S3_ACCESS_KEY", "PROD_S3_SECRET_KEY")
    )


async def auto(*, with_videos: bool) -> None:
    """Старт контейнера: подтянуть свежий слепок, если он появился.

    Ни одна ветка здесь не имеет права уронить старт сервиса, поэтому все сбои
    гасятся: разработчик без кредов, без интернета или с пустым бакетом должен
    получить поднявшийся сервис, пусть и со старым содержимым базы.
    """
    settings = get_settings()
    if have_prod_creds():
        try:
            copy_content(with_videos=with_videos)
        except Exception as exc:  # noqa: BLE001 — сеть и чужой сервер; старт важнее
            print(f"объекты не скопировались ({exc}), продолжаем с тем, что есть")
    else:
        print("PROD_S3_* не заданы — контент с прода не тянем, работаем с локальным")

    try:
        tag = snapshot_tag(settings)
        if tag is None:
            print("слепка контента в бакете нет — заливаем только пустые таблицы")
            await seed_if_empty()
            return
        marker = get_object_bytes(MARKER_KEY, settings)
        applied = marker.decode("utf-8") if marker else ""
        if applied == tag and await _tables_filled():
            print("слепок контента не менялся — база уже совпадает с боевой")
            return
        await reseed()
        put_object_bytes(MARKER_KEY, tag.encode("utf-8"), settings, "application/json")
        print("локальный контент приведён к боевому")
    except Exception as exc:  # noqa: BLE001 — то же: старт сервиса важнее свежести
        print(f"слепок не применился ({exc}), сервис поднимается с текущей базой")


def main() -> None:
    parser = argparse.ArgumentParser(description="Привести локальный контент к боевому")
    parser.add_argument(
        "--auto",
        action="store_true",
        help="режим старта: обновить, только если слепок сменился; не падать",
    )
    parser.add_argument(
        "--with-videos", action="store_true", help="тянуть и видео-разборы (десятки гигабайт)"
    )
    parser.add_argument(
        "--force-objects", action="store_true", help="перекачать объекты, а не только изменившиеся"
    )
    args = parser.parse_args()

    if args.auto:
        asyncio.run(auto(with_videos=args.with_videos))
        return

    ok = copy_content(force=args.force_objects, with_videos=args.with_videos)
    if not ok:
        raise SystemExit("объекты доехали не все — сид не трогаем, запусти команду ещё раз")
    asyncio.run(reseed())
    settings = get_settings()
    tag = snapshot_tag(settings)
    if tag is not None:
        put_object_bytes(MARKER_KEY, tag.encode("utf-8"), settings, "application/json")
    print("локальный контент совпадает с боевым")


if __name__ == "__main__":
    main()
