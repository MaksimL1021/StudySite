"""Announcement ORM — одно объявление курса, которое пишет админ или помощник.

Лента одностороннего вещания: редактор публикует, ученик читает и вручную
отмечает прочитанным (отметка живёт в сервисе progress, namespace
``announcements``, по ключу ``str(id)``). Поэтому id — устойчивый UUID, а не
слаг: правка заголовка или даты не должна сбрасывать чужие отметки.
"""

import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Announcement(Base):
    """Объявление курса: дата в ленте, заголовок, текст."""

    __tablename__ = "content_announcements"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    course_id: Mapped[str] = mapped_column(String(64), index=True)
    # Дата, под которой объявление стоит в ленте (ключ сортировки). Её ставит автор,
    # поэтому она отдельно от created_at: объявление можно датировать задним числом.
    date: Mapped[date] = mapped_column(Date)
    title: Mapped[str] = mapped_column(String(200))
    text: Mapped[str] = mapped_column(Text)
    # Кто опубликовал (зачаток аудита: редакторов несколько — админ и помощники).
    author_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
