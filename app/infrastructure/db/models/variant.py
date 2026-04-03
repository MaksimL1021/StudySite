from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class VariantOrm(Base):
    __tablename__ = "variants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tab_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    group_idx: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    author_idx: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
