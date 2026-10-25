"""Перегоняет картинки-иллюстрации задач (`content_tasks.figure_key`) из PNG в
WebP: те же пиксели весят в 10-13 раз меньше.

Зачем: иллюстрации это единственное, что осталось тяжёлым при открытии блока.
JSON номера после сжатия на gateway весит 5-17 КБ, а один блок №3 тянул ~1.2 МБ
картинок (53 скриншота схем БД, в среднем 149 КБ каждый). Подписанная ссылка на
объект меняется от запроса к запросу, поэтому браузерный кэш тут не помогает:
картинки качаются заново при каждом заходе.

Качество 90 выбрано по замеру на мелком тексте схем БД (подписи полей): при 2x
увеличении артефактов не видно, а вес падает с 328 КБ до 26 КБ. Ниже 90 не
опускаемся - текст мелкий, запас нужен.

Идемпотентен: ключи, уже оканчивающиеся на .webp, пропускаются. Старый PNG по
умолчанию остаётся в бакете (страховка); удалить его - отдельным флагом, после
того как проверил страницу глазами.

Нужен Pillow, которого НЕТ в прод-образе content (это разовая миграция, тащить
её зависимость в рантайм незачем). Поэтому запускать в одноразовом контейнере:

    docker compose -f docker-compose.prod.yml run --rm --no-deps \
        --entrypoint sh content -c \
        "pip install --quiet pillow && python -m app.optimize_figures --dry-run"
"""

import argparse
import asyncio
import io

from PIL import Image
from sqlalchemy import select

from app.core.config import get_settings
from app.core.storage import delete_object, get_object_bytes, put_object_bytes
from app.db.session import get_sessionmaker
from app.models.task import ContentTask

WEBP_QUALITY = 90


def to_webp(raw: bytes) -> bytes:
    """PNG -> WebP с тем же разрешением. RGB (не RGBA): у скриншотов условия
    прозрачности нет, а альфа-канал только добавил бы вес."""
    image = Image.open(io.BytesIO(raw)).convert("RGB")
    buffer = io.BytesIO()
    # method=6 - самый медленный и самый плотный режим кодера; на сотне картинок
    # разовой миграции время не имеет значения, а размер имеет.
    image.save(buffer, "WEBP", quality=WEBP_QUALITY, method=6)
    return buffer.getvalue()


async def run(number: str | None, dry_run: bool, delete_png: bool) -> tuple[int, int, int]:
    """Возвращает (сконвертировано, байт было, байт стало)."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    done = before = after = 0
    async with sessionmaker() as session:
        query = select(ContentTask).where(ContentTask.figure_key.like("%.png"))
        if number:
            query = query.where(ContentTask.number == number)
        result = await session.execute(query)
        for task in result.scalars().all():
            png_key = task.figure_key
            if png_key is None:
                continue
            raw = get_object_bytes(png_key, settings)
            if raw is None:
                print(f"  пропуск: объекта нет в бакете - {png_key}")
                continue
            webp = to_webp(raw)
            webp_key = png_key.removesuffix(".png") + ".webp"
            before += len(raw)
            after += len(webp)
            done += 1
            print(f"  {png_key}: {len(raw) // 1024} КБ -> {len(webp) // 1024} КБ")
            if dry_run:
                continue
            put_object_bytes(webp_key, webp, settings, "image/webp")
            task.figure_key = webp_key
            if delete_png:
                delete_object(png_key, settings)
        if not dry_run:
            await session.commit()
    return done, before, after


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", help="ограничиться одним номером (по умолчанию — все)")
    parser.add_argument("--dry-run", action="store_true", help="только посчитать, ничего не менять")
    parser.add_argument(
        "--delete-png",
        action="store_true",
        help="удалить исходный PNG из бакета (по умолчанию остаётся как страховка)",
    )
    args = parser.parse_args()
    done, before, after = asyncio.run(run(args.number, args.dry_run, args.delete_png))
    ratio = f", в {before / after:.1f} раза меньше" if after else ""
    head = "посчитано (ничего не изменено)" if args.dry_run else "сконвертировано"
    print(f"\n{head}: {done}, было {before // 1024} КБ, стало {after // 1024} КБ{ratio}")


if __name__ == "__main__":
    main()
