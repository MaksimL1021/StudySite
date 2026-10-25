"""Проверка, что объявление публикуется в курс, который на площадке есть.

Площадка одного курса: каталога и сервиса course здесь нет, поэтому «известный
курс» это ровно один идентификатор из настроек. Проверка всё равно нужна: с
опечаткой в id объявление уходило бы в базу молча и не показывалось никому.

За Protocol, чтобы правило оставалось тестируемым подделкой.
"""

from typing import Protocol

from app.core.config import Settings


class CourseClient(Protocol):
    """Отвечает, есть ли такой курс."""

    async def exists(self, course_id: str) -> bool:
        """True, если курс есть."""
        ...


class SingleCourseClient:
    """Курс на площадке один, его идентификатор задан настройкой COURSE_ID."""

    def __init__(self, settings: Settings) -> None:
        self._course_id = settings.course_id

    async def exists(self, course_id: str) -> bool:
        return course_id == self._course_id
