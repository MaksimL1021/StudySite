"""Проставление content_tasks.answer из JSON-манифеста {id: ответ}.

Для задач, где ответ не кодируется в имени картинки (кодируется только для
~87% выгрузки - остальное описано в отдельном документе «Ответы_...», у
некоторых задач это несколько строк, например №25/27). Требует DATABASE_URL.

    python -m app.import_answers --manifest answers.json
"""

import argparse
import asyncio
import json
from pathlib import Path

from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository


async def store(items: dict[str, str]) -> tuple[int, int]:
    """Проставляет answer; возвращает (обновлено, не найдено)."""
    sessionmaker = get_sessionmaker()
    updated = missing = 0
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task_id, answer in items.items():
            if await repo.set_answer(task_id, answer):
                updated += 1
            else:
                missing += 1
        await session.commit()
    return updated, missing


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True, type=Path, help="JSON {id: ответ}")
    args = parser.parse_args()
    items = json.loads(args.manifest.read_text(encoding="utf-8"))
    updated, missing = asyncio.run(store(items))
    print(f"обновлено: {updated}, не найдено задач: {missing}")


if __name__ == "__main__":
    main()
