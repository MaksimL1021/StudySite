"""Variant service — витрина раздела «Варианты» и её правка из админки.

Сам вариант решается на источнике, у нас витрина и наш видео-разбор. `id`
варианта не меняется никогда: по нему у учеников стоят отметки «решено».

Разбор устроен как у работы номера: файл лежит в нашем хранилище, в базе ключ
объекта, наружу идёт коротко живущая подписанная ссылка. Поэтому витрину отдаёт
уже сервис, а не роутер: подписать ссылку можно только здесь, где есть настройки.
"""

from typing import BinaryIO

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.storage import delete_object, presigned_get_url
from app.models.variant import ContentVariant
from app.repositories.variant import VariantRepository
from app.services.video_file import store_video
from sfc_schemas.content import Timecode, VariantIn, VariantSchema, VariantUpdate


class VariantService:
    """Business layer for the variants showcase."""

    def __init__(self, repo: VariantRepository, settings: Settings) -> None:
        self._repo = repo
        self._settings = settings

    def _to_out(self, variant: ContentVariant) -> VariantSchema:
        return VariantSchema(
            id=variant.id,
            year=variant.year,
            section=variant.section,
            name=variant.name,
            source_url=variant.source_url,
            video_url=(
                presigned_get_url(
                    variant.video_key, self._settings, ttl=self._settings.s3_video_url_ttl
                )
                if variant.video_key
                else None
            ),
            timecodes=[Timecode(**t) for t in (variant.timecodes or [])],
            position=variant.position,
        )

    async def list_all(self) -> list[VariantSchema]:
        """Вся витрина: год → раздел → варианты."""
        return [self._to_out(v) for v in await self._repo.list_all()]

    async def create(self, draft: VariantIn) -> VariantSchema:
        """Добавить вариант. Слаг должен быть свободен: он же ключ отметки
        «решено», и занять его дважды значит слить два варианта в один."""
        if await self._repo.get(draft.id) is not None:
            raise ValidationError(f"вариант с id «{draft.id}» уже есть")
        position = await self._repo.next_position(draft.year, draft.section)
        variant = await self._repo.add(
            ContentVariant(
                id=draft.id,
                year=draft.year.strip(),
                section=draft.section.strip(),
                name=draft.name.strip(),
                source_url=draft.source_url.strip(),
                position=position,
            )
        )
        return self._to_out(variant)

    async def update(self, variant_id: str, draft: VariantUpdate) -> VariantSchema:
        """Переписать вариант. 404, если его нет. Разбор не трогаем: он заводится
        и правится на самой странице варианта."""
        variant = await self._require(variant_id)
        moved = variant.year != draft.year.strip() or variant.section != draft.section.strip()
        variant.year = draft.year.strip()
        variant.section = draft.section.strip()
        variant.name = draft.name.strip()
        variant.source_url = draft.source_url.strip()
        if moved:
            # Переехал в другой раздел — встаёт в его конец, а не в старое место.
            variant.position = await self._repo.next_position(variant.year, variant.section)
        return self._to_out(variant)

    async def set_video(
        self,
        variant_id: str,
        timecodes: list[Timecode],
        filename: str | None,
        stream: BinaryIO | None,
        content_type: str,
    ) -> VariantSchema:
        """Завести или переписать разбор варианта (файл и таймкоды).

        Файл необязателен, когда разбор уже есть: чаще всего правят только
        таймкоды, и перезаливать ради этого сотни мегабайт бессмысленно.
        """
        variant = await self._require(variant_id)
        marks = [{"time": t.time, "label": t.label} for t in timecodes] or None

        if stream is None:
            if variant.video_key is None:
                raise ValidationError("нужен файл разбора")
            variant.timecodes = marks
            return self._to_out(variant)

        key = store_video(
            f"videos/variants/{variant_id}", filename, stream, content_type, self._settings
        )
        previous = variant.video_key
        variant.video_key = key
        variant.timecodes = marks
        # Сменилось расширение — старый файл больше ни на что не ссылается, а
        # разборы тяжёлые: место под ними держать незачем.
        if previous and previous != key:
            delete_object(previous, self._settings)
        return self._to_out(variant)

    async def delete_video(self, variant_id: str) -> VariantSchema:
        """Убрать разбор варианта вместе с файлом; сам вариант остаётся в витрине."""
        variant = await self._require(variant_id)
        if variant.video_key is None:
            raise NotFoundError(f"у варианта {variant_id} нет разбора")
        key = variant.video_key
        variant.video_key = None
        variant.timecodes = None
        delete_object(key, self._settings)
        return self._to_out(variant)

    async def delete(self, variant_id: str) -> None:
        """Убрать вариант из витрины вместе с файлом разбора. 404, если его нет."""
        variant = await self._require(variant_id)
        key = variant.video_key
        await self._repo.delete(variant)
        if key:
            delete_object(key, self._settings)

    async def _require(self, variant_id: str) -> ContentVariant:
        """Вариант или 404: сообщение одно на все операции."""
        variant = await self._repo.get(variant_id)
        if variant is None:
            raise NotFoundError(f"вариант {variant_id} не найден")
        return variant
