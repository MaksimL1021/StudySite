"""ContentVariantSource ORM — память импорта витрины из архива KompEGE.

Каждый вариант, который импорт когда-либо видел, оставляет здесь строку с ключом
источника (`kim:25205190` или `url:<адрес>` для вариантов без kim). Импорт
добавляет в витрину только варианты с НЕвиданным ключом, поэтому:

- вариант, удалённый из админки, назавтра не вернётся (строка-память осталась);
- переименованный или перенесённый редактором в другой раздел не трогается.

Строки не удаляются вместе с вариантом: это не связь, а журнал «уже видели».
"""

from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ContentVariantSource(Base):
    """Ключ варианта на источнике, который импорт уже обработал."""

    __tablename__ = "content_variant_sources"

    key: Mapped[str] = mapped_column(String(600), primary_key=True)
    # Слаг варианта, заведённого по этому ключу (для справки: вариант могли удалить).
    variant_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
