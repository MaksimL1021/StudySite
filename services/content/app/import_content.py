"""Импорт задач из манифеста миграции (tools/content_migration) в БД content.

Читает manifest.jsonl (записи с ключом объекта) и upsert'ит их в content_tasks по
ключу — идемпотентно, повторный прогон не плодит дублей. Ответы и канонизация
граней здесь не трогаются (отдельные шаги). Требует DATABASE_URL в окружении.

    python -m app.import_content --manifest ../../tools/content_migration/out/manifest.jsonl
"""

import argparse
import asyncio
import json
from pathlib import Path

from app.db.session import get_sessionmaker
from app.faces import canonical_face
from app.models.task import ContentTask
from app.repositories.task import ContentTaskRepository

# Виды записей манифеста, за которыми стоит картинка в бакете.
IMAGE_KINDS = {"task", "task_no_answer", "task_multipage"}


def read_tasks(manifest: Path) -> list[ContentTask]:
    """Читает манифест (синхронно) и собирает задачи с ключом объекта."""
    tasks: list[ContentTask] = []
    for line in manifest.read_text(encoding="utf-8").splitlines():
        record = json.loads(line)
        if record.get("kind") not in IMAGE_KINDS or not record.get("key"):
            continue
        face = canonical_face(record["gran_slug"])
        answer = record.get("answer")
        tasks.append(
            ContentTask(
                id=record["key"],
                number=record["number"],
                gran_slug=record["gran_slug"],
                subnumber=record["subnumber"],
                face=face.value if face else None,
                answer=answer if answer else None,
            )
        )
    return tasks


async def store(tasks: list[ContentTask]) -> None:
    """Upsert'ит задачи в content_tasks (идемпотентно по ключу)."""
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task in tasks:
            await repo.upsert(task)
        await session.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True, type=Path, help="manifest.jsonl из миграции")
    args = parser.parse_args()
    tasks = read_tasks(args.manifest)
    asyncio.run(store(tasks))
    print(f"импортировано задач: {len(tasks)}")


if __name__ == "__main__":
    main()
