"""Data-access layer for work videos — the only place that talks to the DB session
for this table."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.video import ContentVideo


class VideoRepository:
    """Read/write access to the content_videos table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_number(self, number: str) -> Sequence[ContentVideo]:
        """Разборы всех работ номера."""
        result = await self._session.execute(
            select(ContentVideo)
            .where(ContentVideo.number == number)
            .order_by(ContentVideo.gran_slug)
        )
        return result.scalars().all()

    async def get(self, number: str, gran_slug: str) -> ContentVideo | None:
        """Разбор одной работы; None, если его нет."""
        result = await self._session.execute(
            select(ContentVideo).where(
                ContentVideo.number == number, ContentVideo.gran_slug == gran_slug
            )
        )
        return result.scalar_one_or_none()

    async def add(self, video: ContentVideo) -> ContentVideo:
        """Добавить разбор (коммит делает unit of work)."""
        self._session.add(video)
        await self._session.flush()
        return video

    async def delete(self, video: ContentVideo) -> None:
        """Убрать разбор работы."""
        await self._session.delete(video)
