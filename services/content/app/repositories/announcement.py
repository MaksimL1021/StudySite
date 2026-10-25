"""Data-access layer for course announcements — the only place that talks to the
DB session for this table."""

import uuid
from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.announcement import Announcement


class AnnouncementRepository:
    """Read/write access to the content_announcements table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_course(self, course_id: str) -> Sequence[Announcement]:
        """Лента курса, новое сверху (при равных датах — позже созданное выше)."""
        result = await self._session.execute(
            select(Announcement)
            .where(Announcement.course_id == course_id)
            .order_by(Announcement.date.desc(), Announcement.created_at.desc())
        )
        return result.scalars().all()

    async def get(self, announcement_id: uuid.UUID) -> Announcement | None:
        """Одно объявление по id; None, если такого нет."""
        return await self._session.get(Announcement, announcement_id)

    async def add(self, announcement: Announcement) -> Announcement:
        """Добавить объявление в сессию (коммит делает unit of work)."""
        self._session.add(announcement)
        await self._session.flush()
        return announcement

    async def delete(self, announcement_id: uuid.UUID) -> bool:
        """Удалить объявление; False, если такого нет."""
        announcement = await self._session.get(Announcement, announcement_id)
        if announcement is None:
            return False
        await self._session.delete(announcement)
        return True
