"""Заливка приложенных файлов с входными данными (задачи №3/9/17/18/22/24/26/27
и т.п., которые нужно решать программой) в бакет + проставление content_tasks.
file_key (и file_key_b, если у задачи два варианта входных данных).

Читает `files/<номер>/<слаг-грани>/<подномер>[-a|-b].<расширение>` (.txt/.xlsx/
.xls/.ods — какое исходное; суффикс `-a`/`-b` — второй приложенный файл, например
№27 «вариант А»/«вариант Б», без суффикса — обычная задача с одним файлом),
заливает каждый в бакет под ключом `numbers/<номер>/<слаг-грани>/<подномер>[-b].
<расширение>` и проставляет file_key/file_key_b у задачи с id
`numbers/<номер>/<слаг-грани>/<подномер>.png` (id всегда .png — это ключ картинки
условия, а не приложения). Требует DATABASE_URL и S3_* в окружении.

    python -m app.import_files --files ../../tools/content_migration/files
"""

import argparse
import asyncio
import mimetypes
import re
from pathlib import Path

from app.core.config import get_settings
from app.core.storage import put_object_bytes
from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository

_VARIANT_SUFFIX = re.compile(r"-(a|b)$")


def read_files(root: Path) -> list[tuple[str, bool, str, bytes]]:
    """Собирает (id задачи, второй_вариант, ключ бакета, байты) из files/<номер>/
    <грань>/<подномер>[-a|-b].*."""
    items: list[tuple[str, bool, str, bytes]] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        parts = path.relative_to(root).with_suffix("").parts
        if len(parts) != 3:
            continue
        number, gran_slug, stem = parts
        m = _VARIANT_SUFFIX.search(stem)
        is_b = m is not None and m.group(1) == "b"
        subnumber = _VARIANT_SUFFIX.sub("", stem) if m else stem
        task_id = f"numbers/{number}/{gran_slug}/{subnumber}.png"
        suffix = "-b" if is_b else ""
        bucket_key = f"numbers/{number}/{gran_slug}/{subnumber}{suffix}{path.suffix}"
        data = path.read_bytes()
        if data:
            items.append((task_id, is_b, bucket_key, data))
    return items


async def store(items: list[tuple[str, bool, str, bytes]]) -> tuple[int, int]:
    """Заливает файлы в бакет и проставляет file_key/file_key_b; возвращает
    (обновлено, не найдено)."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    updated = missing = 0
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        for task_id, is_b, bucket_key, data in items:
            content_type = mimetypes.guess_type(bucket_key)[0] or "application/octet-stream"
            put_object_bytes(bucket_key, data, settings, content_type)
            ok = await (
                repo.set_file_key_b(task_id, bucket_key)
                if is_b
                else repo.set_file_key(task_id, bucket_key)
            )
            if ok:
                updated += 1
            else:
                missing += 1
        await session.commit()
    return updated, missing


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--files", required=True, type=Path, help="папка files/")
    args = parser.parse_args()
    items = read_files(args.files)
    updated, missing = asyncio.run(store(items))
    print(f"обновлено: {updated}, не найдено задач: {missing}")


if __name__ == "__main__":
    main()
