"""ContentVariant ORM — вариант ЕГЭ в разделе «Варианты».

Сам вариант всегда решается на источнике (kompege и т.п.), у нас его нет: здесь
только витрина (год → раздел → вариант) и наш видео-разбор, который снят не для
всех. Разбор устроен как у работы номера: файл лежит в нашем хранилище, в базе
ключ объекта, ученику уходит подписанная ссылка. Есть файл — страница покажет
плеер, нет — пунктирную рамку.

``id`` — сегмент маршрута `/learn/<курс>/variants/<id>` и он же ключ отметки
«решено» в прогрессе (namespace `variants`), поэтому он стабильный слаг, а не
автоинкремент: переименование варианта не должно сбрасывать чужие отметки.
"""

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ContentVariant(Base):
    """Вариант в витрине: год, раздел, имя, ссылка на источник, наш разбор."""

    __tablename__ = "content_variants"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    # Учебный год витрины, например «2026/2027». Текущий показывается сверху.
    year: Mapped[str] = mapped_column(String(16), index=True)
    # Раздел внутри года: категория («Официальные варианты») либо автор.
    section: Mapped[str] = mapped_column(String(200))
    name: Mapped[str] = mapped_column(String(200))
    source_url: Mapped[str] = mapped_column(String(500))
    # Ключ файла разбора в бакете: videos/variants/<id>.<расширение>.
    # NULL — разбора нет, страница варианта покажет пунктирную рамку вместо плеера.
    video_key: Mapped[str | None] = mapped_column(String(256), nullable=True)
    # Таймкоды разбора: [{"time": "02:40", "label": "Задания 1 по 8"}]. NULL — меток
    # нет, но сам разбор может быть: плеер покажем с пустой панелью.
    timecodes: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    # Порядок внутри года: раздел * 1000 + место в разделе. Так новый вариант
    # встаёт в конец своего раздела, не трогая остальные.
    position: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
