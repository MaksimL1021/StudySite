"""Переносит все задачи одного номера ЕГЭ на другой номер: физически
переименовывает объекты в бакете (`numbers/<старый>/...` → `numbers/<новый>/...`,
copy+delete — у S3 нет атомарного move) и переписывает number/id/figure_key/
file_key/file_key_b у затронутых строк content_tasks. id — первичный ключ, так
что строку не UPDATE' им, а пересоздаём (новая строка + удаление старой).

Отказывает, если у номера-назначения уже есть задачи — чтобы не столкнуть новый
контент со старым молча (см. --force, только если ты точно знаешь, что делаешь).

Используется при пересдвиге нумерации ЕГЭ между годами (старый номер X
упраздняется — см. app.delete_number, — на его место переезжает номер Y).

    python -m app.renumber --old 13 --new 10
"""

import argparse
import asyncio

from sqlalchemy import select

from app.core.config import get_settings
from app.core.storage import copy_object, delete_object
from app.db.session import get_sessionmaker
from app.models.task import ContentTask


def _rekey(key: str, old_prefix: str, new_prefix: str) -> str:
    assert key.startswith(old_prefix), f"ключ {key!r} не начинается с {old_prefix!r}"
    return new_prefix + key[len(old_prefix) :]


async def run(old: str, new: str, force: bool) -> int:
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    old_prefix = f"numbers/{old}/"
    new_prefix = f"numbers/{new}/"
    async with sessionmaker() as session:
        existing = await session.execute(select(ContentTask.id).where(ContentTask.number == new))
        if existing.first() is not None and not force:
            raise SystemExit(
                f"у номера {new} уже есть задачи — отказ, чтобы не столкнуть контент "
                "(передай --force, если это осознанно)"
            )

        result = await session.execute(select(ContentTask).where(ContentTask.number == old))
        tasks = result.scalars().all()
        for task in tasks:
            new_id = _rekey(task.id, old_prefix, new_prefix)
            copy_object(task.id, new_id, settings)
            delete_object(task.id, settings)

            new_figure_key = None
            if task.figure_key:
                new_figure_key = _rekey(task.figure_key, old_prefix, new_prefix)
                copy_object(task.figure_key, new_figure_key, settings)
                delete_object(task.figure_key, settings)

            new_file_key = None
            if task.file_key:
                new_file_key = _rekey(task.file_key, old_prefix, new_prefix)
                copy_object(task.file_key, new_file_key, settings)
                delete_object(task.file_key, settings)

            new_file_key_b = None
            if task.file_key_b:
                new_file_key_b = _rekey(task.file_key_b, old_prefix, new_prefix)
                copy_object(task.file_key_b, new_file_key_b, settings)
                delete_object(task.file_key_b, settings)

            session.add(
                ContentTask(
                    id=new_id,
                    number=new,
                    gran_slug=task.gran_slug,
                    subnumber=task.subnumber,
                    face=task.face,
                    answer=task.answer,
                    body_text=task.body_text,
                    figure_key=new_figure_key,
                    file_key=new_file_key,
                    file_key_b=new_file_key_b,
                )
            )
            await session.delete(task)
        await session.commit()
    return len(tasks)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--old", required=True, help="текущий номер, который переезжает")
    parser.add_argument("--new", required=True, help="номер, на место которого он встаёт")
    parser.add_argument(
        "--force", action="store_true", help="перенести, даже если у --new уже есть задачи"
    )
    args = parser.parse_args()
    moved = asyncio.run(run(args.old, args.new, args.force))
    print(f"перенесено задач: {moved} ({args.old} → {args.new})")


if __name__ == "__main__":
    main()
