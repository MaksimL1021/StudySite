"""Переносит задачи из одной работы номера в другую (`gran_slug` → `gran_slug`).

Нужен, когда задачи легли не в ту работу: в №7 четыре задачи про сканирование
(dpi/ppi) лежали во второй работе «Кодирование звука», хотя это графика и место им
в первой. Из админки такое не правится: работа задачи это часть её ключа.

Что делает:

* выбранные задачи встают в КОНЕЦ работы-назначения (подномера идут следом за
  последним уже существующим), грань пересчитывается по слагу (`canonical_face`);
* оставшиеся задачи исходной работы перенумеровываются подряд с 1, чтобы в
  переключателе задач не осталось дырки;
* объекты бакета переезжают вместе с задачей (скриншот условия, иллюстрация,
  приложенные файлы): ключ строится из номера, работы и подномера, как в
  `app.import_*`. Объекта может не быть - у расшифрованных в текст задач
  скриншоты снесены `app.prune_base_images`, - тогда переносится только строка.

id - первичный ключ, поэтому строки не UPDATE'ятся, а пересоздаются (новая строка
плюс удаление старой), как в `app.renumber`.

ВАЖНО: id задачи это ещё и ключ отметки «в избранном» (сервис `progress`). У
перенесённых задач отметки учеников осыплются - это цена переезда, вернуть их
нельзя. Прогресс по работам (`works`) висит на слаге и не трогается.

    python -m app.move_tasks --number 7 --from кр2 --to кр1 --subnumbers 1-4 --dry-run
    python -m app.move_tasks --number 7 --from кр2 --to кр1 --subnumbers 1,2,3,4
"""

import argparse
import asyncio
import re
from pathlib import PurePosixPath

from sqlalchemy import select

from app.core.config import Settings, get_settings
from app.core.storage import copy_object, delete_object, object_exists
from app.db.session import get_sessionmaker
from app.faces import canonical_face
from app.models.task import ContentTask


def parse_subnumbers(raw: str) -> list[int]:
    """«1,2,3», «1-4» или вперемешку → отсортированный список подномеров."""
    out: set[int] = set()
    for chunk in raw.split(","):
        part = chunk.strip()
        if not part:
            continue
        span = re.fullmatch(r"(\d+)-(\d+)", part)
        if span:
            out.update(range(int(span.group(1)), int(span.group(2)) + 1))
        else:
            out.add(int(part))
    if not out:
        raise SystemExit("не указан ни один подномер")
    return sorted(out)


def task_key(number: str, gran_slug: str, subnumber: int, like: str) -> str:
    """Ключ задачи в бакете: как в выгрузке, расширение берём у старого ключа."""
    return f"numbers/{number}/{gran_slug}/{subnumber}{PurePosixPath(like).suffix}"


def companion_key(key: str, old_id: str, new_id: str) -> str:
    """Ключ спутника задачи (иллюстрация, приложенный файл) рядом с её новым ключом.

    Имена спутников строятся от имени самой задачи (`5.png` → `5__fig.png`), так что
    достаточно подменить у них общую часть.
    """
    old_stem = str(PurePosixPath(old_id).with_suffix(""))
    new_stem = str(PurePosixPath(new_id).with_suffix(""))
    return new_stem + key[len(old_stem) :] if key.startswith(old_stem) else key


def relocate(key: str | None, old_id: str, new_id: str, settings: Settings) -> str | None:
    """Переносит объект бакета под новый ключ; None на входе — переносить нечего."""
    if key is None:
        return None
    target = companion_key(key, old_id, new_id)
    if target != key and object_exists(key, settings):
        copy_object(key, target, settings)
        delete_object(key, settings)
    return target


def plan_moves(
    from_tasks: list[ContentTask], to_tasks: list[ContentTask], picked: list[int], target: str
) -> list[tuple[ContentTask, str, int]]:
    """Кто куда едет: сначала выбранные в конец работы-назначения, затем остаток
    исходной работы подряд с 1 (в прежнем порядке). Порядок списка важен: место
    перенумерованной задачи освобождает та, что уехала раньше."""
    moves: list[tuple[ContentTask, str, int]] = []
    next_sub = max(t.subnumber for t in to_tasks) + 1
    for task in [t for t in from_tasks if t.subnumber in picked]:
        moves.append((task, target, next_sub))
        next_sub += 1
    for i, task in enumerate([t for t in from_tasks if t.subnumber not in picked], start=1):
        if task.subnumber != i:
            moves.append((task, task.gran_slug, i))
    return moves


async def run(number: str, source: str, target: str, picked: list[int], dry_run: bool) -> int:
    settings = get_settings()
    sessionmaker = get_sessionmaker()
    if canonical_face(target) is None:
        raise SystemExit(f"не разобрал грань работы {target!r}")
    async with sessionmaker() as session:
        found = await session.execute(
            select(ContentTask)
            .where(ContentTask.number == number)
            .where(ContentTask.gran_slug.in_([source, target]))
            .order_by(ContentTask.subnumber)
        )
        rows = list(found.scalars().all())
        from_tasks = [t for t in rows if t.gran_slug == source]
        to_tasks = [t for t in rows if t.gran_slug == target]
        if not from_tasks:
            raise SystemExit(f"у номера {number} нет работы {source!r}")
        if not to_tasks:
            raise SystemExit(f"у номера {number} нет работы {target!r}")
        missing = [n for n in picked if n not in {t.subnumber for t in from_tasks}]
        if missing:
            raise SystemExit(f"в работе {source!r} нет задач с подномерами: {missing}")

        moves = plan_moves(from_tasks, to_tasks, picked, target)
        for task, gran, sub in moves:
            new_id = task_key(number, gran, sub, task.id)
            print(f"{task.id} → {new_id}")
            if dry_run:
                continue
            fields = {
                "id": new_id,
                "number": number,
                "gran_slug": gran,
                "subnumber": sub,
                "face": canonical_face(gran),
                "answer": task.answer,
                "body_text": task.body_text,
                "figure_key": relocate(task.figure_key, task.id, new_id, settings),
                "file_key": relocate(task.file_key, task.id, new_id, settings),
                "file_key_b": relocate(task.file_key_b, task.id, new_id, settings),
            }
            if object_exists(task.id, settings):
                copy_object(task.id, new_id, settings)
                delete_object(task.id, settings)
            # Удаляем до вставки и по одной: новый ключ задачи может оказаться тем,
            # который только что освободила предыдущая, а одним flush'ем SQLAlchemy
            # сделала бы INSERT раньше DELETE и упёрлась в первичный ключ.
            await session.delete(task)
            await session.flush()
            session.add(ContentTask(**fields))
            await session.flush()
        if not dry_run:
            await session.commit()
    return len(moves)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", required=True, help="номер ЕГЭ, например 7")
    parser.add_argument("--from", dest="source", required=True, help="слаг работы-источника")
    parser.add_argument("--to", dest="target", required=True, help="слаг работы-назначения")
    parser.add_argument("--subnumbers", required=True, help="подномера: «1,2,3» или «1-4»")
    parser.add_argument("--dry-run", action="store_true", help="только показать план")
    args = parser.parse_args()
    moved = asyncio.run(
        run(args.number, args.source, args.target, parse_subnumbers(args.subnumbers), args.dry_run)
    )
    print(f"переставлено задач: {moved}{' (dry-run)' if args.dry_run else ''}")


if __name__ == "__main__":
    main()
