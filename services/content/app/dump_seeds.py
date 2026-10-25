"""Выгрузить слепок контента в бакет. Запускает АВТОР на проде.

Боевая база — источник истины по контенту: задачи правятся выгрузкой и админкой,
названия работ и витрина вариантов тоже. Разработчику на машину это приезжает
слепком в бакете (`_seed/*`), который он забирает вместе с картинками
(`python -m app.sync_local`).

    docker compose -f docker-compose.prod.yml exec content python -m app.dump_seeds
    python -m app.dump_seeds --every 86400   # так это крутится на проде (сервис seeds-dump)

Руками запускать не надо: на проде слепок обновляет отдельный сервис раз в сутки,
а разработчик подхватывает его на подъёме стека (`app.sync_local --auto`). Команда
остаётся для случая «нужно прямо сейчас».

Выгружаются ровно три таблицы: задачи, названия работ, витрина вариантов. Видео,
объявления и тем более пользователи с покупками сюда не едут: видео это десятки
гигабайт, остальное — не структура курса, а живые данные учеников.
"""

import argparse
import asyncio
import time

from app import seed_blocks, seed_content, seed_variants
from app.db.session import get_engine


async def dump_all() -> None:
    """Выгрузить все три сида подряд.

    Движок закрываем за собой: он кэширован на процесс и привязывается к циклу
    событий, в котором создан, а в режиме ``--every`` каждый прогон идёт в своём
    цикле (``asyncio.run``). Без dispose второй виток падает на «attached to a
    different loop», и слепок перестаёт обновляться совсем.
    """
    try:
        await seed_content.dump()
        await seed_blocks.dump()
        await seed_variants.dump()
    finally:
        await get_engine().dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Выгрузить слепок контента в бакет")
    parser.add_argument(
        "--every", type=int, default=0, help="повторять раз в N секунд (0 — один прогон)"
    )
    args = parser.parse_args()

    if not args.every:
        asyncio.run(dump_all())
        print("слепок контента в бакете обновлён")
        return
    while True:
        try:
            asyncio.run(dump_all())
            print("слепок контента в бакете обновлён")
        except Exception as exc:  # noqa: BLE001 — хранилище/база; пробуем в следующий раз
            print(f"слепок не выгрузился ({exc}), повтор через {args.every}s")
        time.sleep(args.every)


if __name__ == "__main__":
    main()
