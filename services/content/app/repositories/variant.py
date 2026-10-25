"""Data-access layer for course variants — the only place that talks to the DB
session for this table."""

from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.variant import ContentVariant


class VariantRepository:
    """Read/write access to the content_variants table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_all(self) -> Sequence[ContentVariant]:
        """Вся витрина: свежий год сверху, внутри года — по position."""
        result = await self._session.execute(
            select(ContentVariant).order_by(
                ContentVariant.year.desc(), ContentVariant.position, ContentVariant.id
            )
        )
        return result.scalars().all()

    async def get(self, variant_id: str) -> ContentVariant | None:
        """Один вариант по слагу; None, если такого нет."""
        return await self._session.get(ContentVariant, variant_id)

    async def add(self, variant: ContentVariant) -> ContentVariant:
        """Добавить вариант в сессию (коммит делает unit of work)."""
        self._session.add(variant)
        await self._session.flush()
        return variant

    async def delete(self, variant: ContentVariant) -> None:
        """Убрать вариант из витрины (коммит делает unit of work)."""
        await self._session.delete(variant)

    async def next_position(self, year: str, section: str) -> int:
        """Место в конце своего раздела: максимум внутри раздела + 1.

        Если раздел новый, ставим его после всех разделов года (шаг 1000), чтобы
        порядок существующих не поехал.
        """
        in_section = await self._session.execute(
            select(func.max(ContentVariant.position)).where(
                ContentVariant.year == year, ContentVariant.section == section
            )
        )
        last = in_section.scalar()
        if last is not None:
            return int(last) + 1
        in_year = await self._session.execute(
            select(func.max(ContentVariant.position)).where(ContentVariant.year == year)
        )
        return (int(in_year.scalar() or 0) // 1000 + 1) * 1000

    async def count(self) -> int:
        """Сколько вариантов уже есть (нужно сиду: он не трогает непустую таблицу)."""
        result = await self._session.execute(select(func.count()).select_from(ContentVariant))
        return int(result.scalar() or 0)
