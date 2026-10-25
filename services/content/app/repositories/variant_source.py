"""Data-access layer for the variant import memory (content_variant_sources)."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.variant_source import ContentVariantSource


class VariantSourceRepository:
    """Read/write access to the content_variant_sources table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def known_keys(self) -> set[str]:
        """Все ключи источников, которые импорт уже видел."""
        result = await self._session.execute(select(ContentVariantSource.key))
        return set(result.scalars().all())

    async def remember(self, key: str, variant_id: str) -> None:
        """Запомнить ключ (коммит делает unit of work)."""
        self._session.add(ContentVariantSource(key=key, variant_id=variant_id))
        await self._session.flush()
