"""ContentVideo ORM — видео-разбор одной работы номера.

Разбор привязан к БЛОКУ грани (папке из выгрузки): в блоке идут подряд задачи
одной работы, и видео у них общее, а таймкоды внутри него указывают на задачи.
Поэтому ключ — пара (номер, слаг блока), и она уникальна.

Файл разбора лежит в нашем хранилище, рядом с картинками задач: в базе только
ключ объекта, а ученику выдаётся коротко живущая подписанная ссылка — тот же
приём, что у условий, и та же защита (без доступа к курсу ссылку не получить).
"""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, String, UniqueConstraint, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ContentVideo(Base):
    """Видео-разбор работы: файл в хранилище + таймкоды."""

    __tablename__ = "content_videos"
    __table_args__ = (UniqueConstraint("number", "gran_slug", name="uq_video_work"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    number: Mapped[str] = mapped_column(String(16), index=True)
    gran_slug: Mapped[str] = mapped_column(String(96))
    # Ключ объекта в бакете: videos/<номер>/<слаг блока>.<расширение>.
    file_key: Mapped[str] = mapped_column(String(256))
    # [{"time": "02:40", "label": "Задача 3"}]. NULL — таймкодов нет, но видео есть.
    timecodes: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
