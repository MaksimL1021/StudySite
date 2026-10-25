"""Announcement service — лента объявлений курса.

Чтение открыто всем, у кого есть активный доступ к курсу (гейт в роутере), запись —
только редакторам (админ и помощники). Сервис ничего не знает про HTTP: он
получает уже провалидированный черновик и id автора.
"""

import uuid
from collections.abc import Sequence

import httpx

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.announcement import Announcement
from app.repositories.announcement import AnnouncementRepository
from app.services.course_client import CourseClient
from sfc_schemas.content import AnnouncementIn


class AnnouncementService:
    """Business layer for course announcements."""

    def __init__(self, repo: AnnouncementRepository, courses: CourseClient) -> None:
        self._repo = repo
        self._courses = courses

    async def list_for_course(self, course_id: str) -> Sequence[Announcement]:
        """Лента курса, новое сверху."""
        return await self._repo.list_for_course(course_id)

    async def create(
        self, course_id: str, draft: AnnouncementIn, author_id: uuid.UUID
    ) -> Announcement:
        """Опубликовать объявление в курсе. 404, если такого курса нет.

        Проверка нужна именно здесь: опечатка в id курса иначе уходит в базу
        молча, и написанное объявление не видит никто.
        """
        try:
            known = await self._courses.exists(course_id)
        except httpx.HTTPError as exc:
            raise ForbiddenError("Не удалось проверить курс") from exc
        if not known:
            raise NotFoundError(f"курс {course_id} не найден")
        return await self._repo.add(
            Announcement(
                course_id=course_id,
                date=draft.date,
                title=draft.title.strip(),
                text=draft.text.strip(),
                author_id=author_id,
            )
        )

    async def update(self, announcement_id: uuid.UUID, draft: AnnouncementIn) -> Announcement:
        """Переписать объявление целиком. 404, если его нет.

        id не меняется намеренно: по нему у учеников стоят отметки «прочитано»,
        и правка опечатки не должна их сбрасывать.
        """
        announcement = await self._repo.get(announcement_id)
        if announcement is None:
            raise NotFoundError("объявление не найдено")
        announcement.date = draft.date
        announcement.title = draft.title.strip()
        announcement.text = draft.text.strip()
        return announcement

    async def delete(self, announcement_id: uuid.UUID) -> None:
        """Удалить объявление. 404, если его нет."""
        if not await self._repo.delete(announcement_id):
            raise NotFoundError("объявление не найдено")
