"""ContentBlock ORM — человекочитаемое название одной работы номера.

Работа (блок грани) это папка из выгрузки, и её слаг (`кр1`, `сплиты_дз`,
`повторение_2`) служит и ключом отметки «пройдено», и адресом внутри номера.
Менять его нельзя, а показывать ученику «сплиты_дз» не хочется — поэтому
название лежит отдельной строкой и правится из админки.

Ключ тот же, что у разбора работы: пара (номер, слаг грани). Записи может не
быть вовсе — тогда страница подписывает работу значением по умолчанию
(«Классная работа», «Повторение 2» и т.п.), поэтому таблица хранит только то,
что автор назвал сам.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, UniqueConstraint, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ContentBlock(Base):
    """Название работы номера: (номер, слаг грани) → заголовок."""

    __tablename__ = "content_blocks"
    __table_args__ = (UniqueConstraint("number", "gran_slug", name="uq_block_title"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    number: Mapped[str] = mapped_column(String(16), index=True)
    gran_slug: Mapped[str] = mapped_column(String(96))
    title: Mapped[str] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
