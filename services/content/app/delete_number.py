"""Безвозвратно удаляет все задачи одного номера ЕГЭ: строки content_tasks и
сами объекты в бакете (картинка условия, иллюстрация, приложенные файлы).
Нужен при пересдвиге нумерации, когда старый номер упраздняется (место
занимает другой номер — см. app.renumber).

    python -m app.delete_number --number 10
"""

import argparse
import asyncio

from sqlalchemy import select

from app.core.config import get_settings
from app.core.storage import delete_object
from app.db.session import get_sessionmaker
from app.models.task import ContentTask


async def run(number: str) -> int:
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        result = await session.execute(select(ContentTask).where(ContentTask.number == number))
        tasks = result.scalars().all()
        for task in tasks:
            delete_object(task.id, settings)
            if task.figure_key:
                delete_object(task.figure_key, settings)
            if task.file_key:
                delete_object(task.file_key, settings)
            if task.file_key_b:
                delete_object(task.file_key_b, settings)
            await session.delete(task)
        await session.commit()
    return len(tasks)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", required=True)
    args = parser.parse_args()
    deleted = asyncio.run(run(args.number))
    print(f"удалено задач: {deleted}")


if __name__ == "__main__":
    main()
