"""Импорт витрины «Варианты» из архива KompEGE.

Берёт архив (`app.kege`), оставляет учебные годы начиная с `KEGE_MIN_YEAR`
(по умолчанию 2025/2026) и заводит в `content_variants` каждый вариант, ключа
которого ещё нет в памяти импорта (`content_variant_sources`). Развилки:

- вариант вышел в уже существующем разделе → встаёт в конец этого раздела;
- раздела ещё нет (новый автор) → раздел появляется после всех разделов года;
- года ещё нет → он появляется вместе с первым вариантом и встаёт сверху витрины;
- у варианта нет kim (внешняя ссылка, как бывало у Яндекса) → слаг по хэшу ссылки;
- вариант уже есть в витрине (заведён руками до импорта) → только запоминаем ключ;
- вариант удалили из админки → не возвращаем: ключ остался в памяти;
- редактор переименовал вариант или перенёс в другой раздел → не трогаем;
- вариант пропал из архива KompEGE → у нас не удаляем, только пишем в лог;
- архив не скачался или разобрался подозрительно коротким → не трогаем ничего.

Видеоразборы KompEGE не берём: разборы у нас свои, их заливают из админки.

    python -m app.sync_variants             # один прогон
    python -m app.sync_variants --dry-run   # показать, что добавится, ничего не писать
    python -m app.sync_variants --every 86400   # прогон и дальше раз в сутки
"""

import argparse
import asyncio
import logging
import time

from app.core.config import get_settings
from app.db.session import get_engine, get_sessionmaker
from app.kege import ArchiveError, ArchiveVariant, fetch_archive
from app.models.variant import ContentVariant
from app.repositories.variant import VariantRepository
from app.repositories.variant_source import VariantSourceRepository

log = logging.getLogger("sync_variants")

# В архиве сотни вариантов. Если разобралось меньше, значит KompEGE поменял
# вёрстку, и лучше не делать ничего, чем делать по обрывку.
MIN_EXPECTED = 50
# Через сколько повторить неудачный прогон в режиме --every, секунд.
RETRY_AFTER = 600


async def sync(*, dry_run: bool) -> list[ArchiveVariant]:
    """Один прогон. Возвращает варианты, которые добавлены (или добавились бы)."""
    archive = fetch_archive()
    if len(archive) < MIN_EXPECTED:
        raise ArchiveError(f"в архиве разобралось всего {len(archive)} вариантов, ждали больше")

    min_year = int(get_settings().kege_min_year[:4])
    wanted = [item for item in archive if item.start_year >= min_year]

    added: list[ArchiveVariant] = []
    sessionmaker = get_sessionmaker()
    async with sessionmaker() as session:
        variants = VariantRepository(session)
        sources = VariantSourceRepository(session)
        known = await sources.known_keys()

        for item in wanted:
            if item.key in known:
                continue
            known.add(item.key)
            if await variants.get(item.slug) is not None:
                # Вариант уже в витрине (заведён до импорта): только запоминаем.
                if not dry_run:
                    await sources.remember(item.key, item.slug)
                continue
            added.append(item)
            if dry_run:
                continue
            position = await variants.next_position(item.year, item.section)
            await variants.add(
                ContentVariant(
                    id=item.slug,
                    year=item.year,
                    section=item.section,
                    name=item.name,
                    source_url=item.source_url,
                    timecodes=None,
                    position=position,
                )
            )
            await sources.remember(item.key, item.slug)

        # Пропавшие из архива: у нас не удаляем (на них могут стоять отметки
        # «решено» и наши разборы), но говорим об этом в логе.
        in_archive = {item.key for item in archive}
        for variant in await variants.list_all():
            if int(variant.year[:4]) < min_year or "kim=" not in variant.source_url:
                continue
            kim = variant.source_url.split("kim=", 1)[1].split("&", 1)[0]
            if f"kim:{kim}" not in in_archive:
                log.warning(
                    "нет в архиве KompEGE: %s «%s» (%s)", variant.id, variant.name, variant.section
                )

        if not dry_run:
            await session.commit()
    return added


async def _sync_and_close(*, dry_run: bool) -> list[ArchiveVariant]:
    # Каждый прогон идёт в своём event loop (asyncio.run), а соединения пула
    # привязаны к циклу, в котором открылись: закрываем их, иначе следующий
    # прогон в режиме --every споткнётся о соединения мёртвого цикла.
    try:
        return await sync(dry_run=dry_run)
    finally:
        await get_engine().dispose()


def run_once(*, dry_run: bool) -> None:
    added = asyncio.run(_sync_and_close(dry_run=dry_run))
    verb = "добавится" if dry_run else "добавлено"
    if not added:
        log.info("новых вариантов нет")
        return
    log.info("%s вариантов: %d", verb, len(added))
    for item in added:
        log.info("  + %s · %s · %s (%s)", item.year, item.section, item.name, item.slug)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--dry-run", action="store_true", help="ничего не писать в базу")
    parser.add_argument(
        "--every", type=int, default=0, help="повторять раз в N секунд (0 — один прогон)"
    )
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")

    if not args.every:
        run_once(dry_run=args.dry_run)
        return
    while True:
        try:
            run_once(dry_run=args.dry_run)
            pause = args.every
        except Exception:
            # Сбой одного прогона (KompEGE лежит, поменял вёрстку, сервис content ещё
            # не докатил миграции) не останавливает проверку: пишем в лог и пробуем
            # снова через RETRY_AFTER, а не через сутки.
            log.exception("прогон импорта не удался, повтор через %d с", RETRY_AFTER)
            pause = min(RETRY_AFTER, args.every)
        time.sleep(pause)


if __name__ == "__main__":
    main()
