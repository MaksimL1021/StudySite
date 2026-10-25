"""Импорт распознанного текста условий (markdown) в content_tasks.body_text.

Читает `bodies/<номер>/<слаг-грани>/<подномер>.md` (только текстовые задачи) и
проставляет body_text у задачи с id `numbers/<номер>/<слаг>/<подномер>.png`. Задачи
с рисунком .md-файла не имеют → body_text остаётся NULL → фронт рисует картинку.
Требует DATABASE_URL.

    python -m app.import_bodies --bodies ../../tools/content_migration/bodies
"""

import argparse
import asyncio
from pathlib import Path

from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository


def read_bodies(root: Path) -> list[tuple[str, str]]:
    """Собирает (id задачи, текст) из дерева bodies/<номер>/<грань>/<подномер>.md."""
    items: list[tuple[str, str]] = []
    for md in sorted(root.rglob("*.md")):
        parts = md.relative_to(root).with_suffix("").parts
        if len(parts) != 3:
            continue
        number, gran_slug, subnumber = parts
        task_id = f"numbers/{number}/{gran_slug}/{subnumber}.png"
        text = md.read_text(encoding="utf-8").strip()
        if text:
            items.append((task_id, text))
    return items


async def store(items: list[tuple[str, str]]) -> tuple[int, int]:
    """Проставляет body_text; возвращает (обновлено, не найдено задач)."""
    sessionmaker = get_sessionmaker()
    updated = missing = 0
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task_id, text in items:
            if await repo.set_body_text(task_id, text):
                updated += 1
            else:
                missing += 1
        await session.commit()
    return updated, missing


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bodies", required=True, type=Path, help="папка bodies/")
    args = parser.parse_args()
    items = read_bodies(args.bodies)
    updated, missing = asyncio.run(store(items))
    print(f"обновлено: {updated}, не найдено задач: {missing}")


if __name__ == "__main__":
    main()
