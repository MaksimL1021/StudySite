"""Сид таблицы content_tasks через общий бакет — чтобы у всех была одна база задач.

Картинки задач живут в общем S3-бакете, но САМИ записи (номер/грань/подномер/ответ/
текст условия) — в postgres, локальном у каждого. Ответы держать в git нельзя, поэтому
сид ездит рядом с картинками: JSONL-объект ``_seed/content_tasks.jsonl`` в том же бакете.

    python -m app.seed_content --dump    # автор: выгрузить текущую таблицу в бакет
    python -m app.seed_content           # старт: импортировать сид, ЕСЛИ таблица пуста
    python -m app.seed_content --force   # привести таблицу к сиду (локально)

Импорт идемпотентен (upsert по ключу) и запускается только на пустой таблице, поэтому
безопасен в стартовой команде сервиса. Требует DATABASE_URL и S3_* в окружении.
"""

import argparse
import asyncio
import json

from sqlalchemy import delete, func, select

from app.core.config import get_settings
from app.core.storage import get_object_bytes, put_object_bytes
from app.db.session import get_sessionmaker
from app.models.task import ContentTask

SEED_KEY = "_seed/content_tasks.jsonl"

# Колонки, которые едут в сид (created_at ставит server_default при вставке).
# file_key/file_key_b тоже обязаны ехать: приложенные файлы с входными данными есть
# у 335 задач, и без этих колонок свежеподнятое окружение теряло бы кнопки скачивания,
# хотя сами файлы в бакете лежат.
FIELDS = (
    "id",
    "number",
    "gran_slug",
    "subnumber",
    "face",
    "answer",
    "body_text",
    "figure_key",
    "file_key",
    "file_key_b",
)


async def dump() -> int:
    """Выгрузить всю таблицу в JSONL и залить в бакет. Возвращает число задач."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        tasks = (await session.execute(select(ContentTask))).scalars().all()
    lines = [json.dumps({f: getattr(t, f) for f in FIELDS}, ensure_ascii=False) for t in tasks]
    payload = ("\n".join(lines) + "\n").encode("utf-8")
    put_object_bytes(SEED_KEY, payload, settings, "application/x-ndjson")
    print(f"выгружено задач в {settings.s3_bucket}/{SEED_KEY}: {len(tasks)}")
    return len(tasks)


async def seed(*, force: bool = False) -> int:
    """Импортировать сид из бакета. Без ``force`` не трогает непустую таблицу."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        count = (await session.execute(select(func.count()).select_from(ContentTask))).scalar_one()
        if count and not force:
            print(f"content_tasks уже наполнена ({count}), сид пропущен")
            return 0
        raw = get_object_bytes(SEED_KEY, settings)
        if raw is None:
            print(f"сид {SEED_KEY} не найден в бакете — пропуск (наполни через --dump)")
            return 0
        rows = [json.loads(line) for line in raw.decode("utf-8").splitlines() if line]
        if count:
            # force означает «как на проде»: задача, удалённая на проде, должна
            # исчезнуть и локально, а merge её бы оставил.
            await session.execute(delete(ContentTask))
        for row in rows:
            await session.merge(ContentTask(**{f: row.get(f) for f in FIELDS}))
        await session.commit()
        print(f"импортировано задач из {SEED_KEY}: {len(rows)}")
        return len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Сид задач (content_tasks)")
    parser.add_argument("--dump", action="store_true", help="выгрузить таблицу в бакет (автор)")
    parser.add_argument("--force", action="store_true", help="заменить таблицу сидом")
    args = parser.parse_args()
    asyncio.run(dump() if args.dump else seed(force=args.force))


if __name__ == "__main__":
    main()
