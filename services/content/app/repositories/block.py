"""Data-access layer for block titles — the only place that talks to the DB
session for this table."""

from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.block import ContentBlock


class ContentBlockRepository:
    """Read/write access to the content_blocks table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_number(self, number: str) -> Sequence[ContentBlock]:
        """Названия всех названных работ номера (безымянные записи не имеют)."""
        result = await self._session.execute(
            select(ContentBlock)
            .where(ContentBlock.number == number)
            .order_by(ContentBlock.gran_slug)
        )
        return result.scalars().all()

    async def list_all(self) -> Sequence[ContentBlock]:
        """Названия работ всех номеров разом (для скелета курса)."""
        result = await self._session.execute(
            select(ContentBlock).order_by(ContentBlock.number, ContentBlock.gran_slug)
        )
        return result.scalars().all()

    async def get(self, number: str, gran_slug: str) -> ContentBlock | None:
        """Название одной работы; None, если его не задавали."""
        result = await self._session.execute(
            select(ContentBlock).where(
                ContentBlock.number == number, ContentBlock.gran_slug == gran_slug
            )
        )
        return result.scalar_one_or_none()

    async def add(self, block: ContentBlock) -> ContentBlock:
        """Добавить название (коммит делает unit of work)."""
        self._session.add(block)
        await self._session.flush()
        return block

    async def delete(self, block: ContentBlock) -> None:
        """Убрать название: работа вернётся к подписи по умолчанию."""
        await self._session.delete(block)

    async def count(self) -> int:
        """Сколько названий уже заведено (нужно сиду: непустую таблицу он не трогает)."""
        result = await self._session.execute(select(func.count()).select_from(ContentBlock))
        return int(result.scalar_one())
