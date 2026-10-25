"""Точечная коррекция канонической грани для всех задач одного (номер, слаг-грани).

Для случаев, когда `app.faces.canonical_face` ошиблась по имени слага — например
слаг содержит "новый" (`дз(новый)`), поэтому автоматически уходит в грань NEW, а
по факту это обычные КР/ДЗ, которые должны считаться в соответствующей колонке.
Массовые данные (картинка/ответ/текст) не трогает, только face. Требует
DATABASE_URL.

    python -m app.fix_face --number 22 --gran-slug "дз(новый)" --face dz
"""

import argparse
import asyncio

from app.db.session import get_sessionmaker
from app.repositories.task import ContentTaskRepository


async def run(number: str, gran_slug: str, face: str) -> int:
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        repo = ContentTaskRepository(session)
        updated = await repo.set_face_for_gran(number, gran_slug, face)
        await session.commit()
    return updated


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--number", required=True)
    parser.add_argument("--gran-slug", required=True)
    parser.add_argument("--face", required=True, choices=["kr", "dz", "repeat", "new"])
    args = parser.parse_args()
    updated = asyncio.run(run(args.number, args.gran_slug, args.face))
    print(f"обновлено: {updated}")


if __name__ == "__main__":
    main()
