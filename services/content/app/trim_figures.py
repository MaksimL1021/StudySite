"""Перекадрирует картинки-иллюстрации задач (`content_tasks.figure_key`): снимает
обрезанный кусок чужого текста сверху и лишние белые поля по краям.

Зачем: при миграции схемы БД (№3) и графы (№1) вырезали из скриншота условия с
запасом, и сверху у многих схем осталась срезанная строка текста задания - на
странице она выглядит мусором, торчащим над рисунком. Пикселей в самих файлах это
касается, поэтому CSS тут бессилен: правим сами объекты бакета.

Что считается мусором: самая верхняя полоса «чернил», которая ОБРЕЗАНА верхним краем
картинки (ink в первых строках), тонкая (не выше ``MAX_STRIP``), широкая (тянется
минимум на ``MIN_SPAN`` ширины - так отличается строка текста от кружка-вершины
графа) и отделена от остального рисунка пустым зазором. Всё остальное не трогаем.
После этого поля подрезаются до ``PAD`` пикселей со всех сторон.

Оригинал перед заменой уезжает в тот же бакет под `figures_backup/<ключ>`: объект
в MinIO единственный, второй копии нет.

Нужен Pillow, которого НЕТ в прод-образе content (разовая операция, тащить
зависимость в рантайм незачем). Поэтому запускать в одноразовом контейнере:

    docker compose -f docker-compose.prod.yml run --rm --no-deps \\
        --entrypoint sh content -c \\
        "pip install --quiet pillow && python -m app.trim_figures --number 3 --dry-run"

Без `--dry-run` объекты перезаписываются. `--dump <папка>` складывает «было/стало»
рядом, чтобы посмотреть глазами до заливки.
"""

import argparse
import asyncio
import io
from pathlib import Path

from PIL import Image
from sqlalchemy import select

from app.core.config import get_settings
from app.core.storage import copy_object, get_object_bytes, object_exists, put_object_bytes
from app.db.session import get_sessionmaker
from app.models.task import ContentTask

#: Пиксель темнее этого считается «чернилами» (скриншоты на белом фоне).
INK_LEVEL = 245
#: Самая высокая полоса, которую можно счесть срезанной строкой текста.
MAX_STRIP = 34
#: Доля ширины, которую должна занимать полоса, чтобы быть строкой, а не вершиной графа.
MIN_SPAN = 0.4
#: Пустой зазор под полосой, отделяющий её от настоящего рисунка.
MIN_GAP = 1
#: Сколько отдельных отрезков чернил должно быть в полосе, чтобы счесть её строкой
#: текста: у рамки или линейки он один, у обрезанных букв их много.
MIN_RUNS = 4
#: Сколько строк сверху проверяем на «полоса обрезана краем картинки».
TOP_TOUCH = 2
#: Белое поле, которое оставляем вокруг рисунка.
PAD = 6
#: Куда уезжают оригиналы.
BACKUP_PREFIX = "figures_backup/"


def ink_rows(image: Image.Image) -> list[tuple[int, int, int]]:
    """Для каждой строки пикселей: ``(левый край чернил, правый, число отрезков)``.

    Пустая строка — ``(-1, -1, 0)``. Число отрезков отличает обрезанную строку
    текста (много коротких кусочков — буквы) от сплошной линии рамки.
    """
    gray = image.convert("L")
    width, height = gray.size
    # Байты вместо попиксельного доступа: у `load()` тип значения зависит от режима
    # картинки, а в «L» это ровно один байт яркости на пиксель.
    pixels = gray.tobytes()
    rows: list[tuple[int, int, int]] = []
    for y in range(height):
        row = pixels[y * width : (y + 1) * width]
        left = right = -1
        runs = 0
        inked = False
        for x in range(width):
            dark = row[x] < INK_LEVEL
            if dark:
                if left < 0:
                    left = x
                right = x
                if not inked:
                    runs += 1
            inked = dark
        rows.append((left, right, runs))
    return rows


def bands(rows: list[tuple[int, int, int]]) -> list[tuple[int, int]]:
    """Полосы непрерывных «непустых» строк: [(первая строка, последняя), …]."""
    out: list[tuple[int, int]] = []
    start = -1
    for y, (left, _, _) in enumerate(rows):
        if left >= 0 and start < 0:
            start = y
        elif left < 0 and start >= 0:
            out.append((start, y - 1))
            start = -1
    if start >= 0:
        out.append((start, len(rows) - 1))
    return out


def trim_box(image: Image.Image) -> tuple[int, int, int, int] | None:
    """Новая рамка кадрирования или None, если картинку трогать не нужно."""
    rows = ink_rows(image)
    found = bands(rows)
    if not found:
        return None
    width, height = image.size
    top_band, *rest = found
    start, end = top_band
    band = [row for row in rows[start : end + 1] if row[0] >= 0]
    strip = bool(
        start < TOP_TOUCH  # полоса обрезана верхним краем картинки
        and end - start + 1 <= MAX_STRIP  # тонкая
        and rest  # под ней есть настоящий рисунок
        and rest[0][0] - end - 1 >= MIN_GAP  # отделена пустым зазором
        and max(right - left for left, right, _ in band) >= width * MIN_SPAN  # широкая, как строка
        and max(runs for _, _, runs in band) >= MIN_RUNS  # из отдельных букв, не линия
    )
    content = rest if strip else found
    if not content:
        return None
    top = content[0][0]
    bottom = content[-1][1]
    inked = [row for row in rows[top : bottom + 1] if row[0] >= 0]
    left = min(x for x, _, _ in inked)
    right = max(x for _, x, _ in inked)
    # Поле сверху не должно «отыграть» обратно срезанную строку: выше неё не
    # поднимаемся, даже если места под поле не хватило.
    ceiling = end + 1 if strip else 0
    box = (
        max(left - PAD, 0),
        max(top - PAD, ceiling),
        min(right + PAD + 1, width),
        min(bottom + PAD + 1, height),
    )
    return box if box != (0, 0, width, height) else None


def retrim(raw: bytes) -> tuple[bytes, tuple[int, int], tuple[int, int]] | None:
    """Байты картинки → перекадрированные байты, (было), (стало). None — не меняли."""
    image = Image.open(io.BytesIO(raw))
    fmt = image.format or "PNG"
    box = trim_box(image)
    if box is None:
        return None
    cropped = image.crop(box)
    buffer = io.BytesIO()
    cropped.save(buffer, fmt)
    return buffer.getvalue(), image.size, cropped.size


async def run(number: str | None, dry_run: bool, dump: Path | None) -> tuple[int, int]:
    """Возвращает (перекадрировано, осмотрено)."""
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    changed = seen = 0
    async with sessionmaker() as session:
        query = select(ContentTask.figure_key).where(ContentTask.figure_key.is_not(None))
        if number:
            query = query.where(ContentTask.number == number)
        keys = sorted({key for (key,) in (await session.execute(query)).all() if key})
    for key in keys:
        raw = get_object_bytes(key, settings)
        if raw is None:
            print(f"нет объекта: {key}")
            continue
        seen += 1
        result = retrim(raw)
        if result is None:
            continue
        data, was, now = result
        changed += 1
        print(f"{key}: {was[0]}x{was[1]} → {now[0]}x{now[1]}")
        if dump:
            name = key.replace("/", "_")
            (dump / f"was_{name}").write_bytes(raw)
            (dump / f"now_{name}").write_bytes(data)
        if dry_run:
            continue
        backup = BACKUP_PREFIX + key
        # Оригинал сохраняем один раз: повторный прогон не должен затереть бэкап
        # уже перекадрированной картинкой.
        if not object_exists(backup, settings):
            copy_object(key, backup, settings)
        put_object_bytes(key, data, settings, "image/png" if key.endswith(".png") else "image/webp")
    return changed, seen


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", help="только этот номер (например 3)")
    parser.add_argument("--dry-run", action="store_true", help="ничего не заливать")
    parser.add_argument("--dump", type=Path, help="папка для копий «было/стало»")
    args = parser.parse_args()
    if args.dump:
        args.dump.mkdir(parents=True, exist_ok=True)
    changed, seen = asyncio.run(run(args.number, args.dry_run, args.dump))
    print(f"осмотрено: {seen}, перекадрировано: {changed}{' (dry-run)' if args.dry_run else ''}")


if __name__ == "__main__":
    main()
