"""Удаляет базовые скриншоты условия в бакете у задач, где условие уже целиком
в тексте (`body_text` проставлен) — картинка в этом случае никогда не
показывается (см. `TaskCondition.tsx`: `image_url` рисуется только пока
`body_text` ещё NULL). Строку и `id` в БД НЕ трогает — только сам объект в
бакете, чтобы освободить место. Идемпотентен: повторный запуск просто не
найдёт уже удалённых объектов (S3 не ругается на удаление несуществующего ключа).

    python -m app.prune_base_images [--number 3]
"""

import argparse
import asyncio

from sqlalchemy import select

from app.core.config import get_settings
from app.core.storage import delete_object
from app.db.session import get_sessionmaker
from app.models.task import ContentTask


async def run(number: str | None) -> int:
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        query = select(ContentTask).where(ContentTask.body_text.is_not(None))
        if number:
            query = query.where(ContentTask.number == number)
        result = await session.execute(query)
        tasks = result.scalars().all()
        for task in tasks:
            delete_object(task.id, settings)
    return len(tasks)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", help="ограничиться одним номером (по умолчанию — все)")
    args = parser.parse_args()
    n = asyncio.run(run(args.number))
    print(f"удалено базовых скриншотов: {n}")


if __name__ == "__main__":
    main()
