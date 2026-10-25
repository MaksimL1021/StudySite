"""Заливка картинок-иллюстраций «гибридных» задач (условие текстом + рисунок,
который не переводится в markdown - граф-схема, БД-диаграмма) в бакет +
проставление content_tasks.figure_key.

Читает `figures/<номер>/<слаг-грани>/<подномер>.png`, заливает каждый в бакет
под ключом `numbers/<номер>/<слаг-грани>/<подномер>__fig.png` и проставляет
figure_key у задачи с id `numbers/<номер>/<слаг-грани>/<подномер>.png`.
Требует DATABASE_URL и S3_* в окружении.

    python -m app.import_figures --figures ../../tools/content_migration/figures
"""

import argparse
import asyncio
from pathlib import Path

from app.core.config import get_settings
from app.core.storage import put_object_bytes
from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository


def read_figures(root: Path) -> list[tuple[str, str, bytes]]:
    """Собирает (id задачи, ключ бакета, байты) из figures/<номер>/<грань>/<подномер>.png."""
    items: list[tuple[str, str, bytes]] = []
    for png in sorted(root.rglob("*.png")):
        parts = png.relative_to(root).with_suffix("").parts
        if len(parts) != 3:
            continue
        number, gran_slug, subnumber = parts
        task_id = f"numbers/{number}/{gran_slug}/{subnumber}.png"
        bucket_key = f"numbers/{number}/{gran_slug}/{subnumber}__fig.png"
        data = png.read_bytes()
        if data:
            items.append((task_id, bucket_key, data))
    return items


async def store(items: list[tuple[str, str, bytes]]) -> tuple[int, int]:
    """Заливает картинки в бакет и проставляет figure_key; возвращает (обновлено, не найдено)."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    updated = missing = 0
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task_id, bucket_key, data in items:
            put_object_bytes(bucket_key, data, settings, "image/png")
            if await repo.set_figure_key(task_id, bucket_key):
                updated += 1
            else:
                missing += 1
        await session.commit()
    return updated, missing


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--figures", required=True, type=Path, help="папка figures/")
    args = parser.parse_args()
    items = read_figures(args.figures)
    updated, missing = asyncio.run(store(items))
    print(f"обновлено: {updated}, не найдено задач: {missing}")


if __name__ == "__main__":
    main()
