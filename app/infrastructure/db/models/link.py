from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class LinkOrm(Base):
    __tablename__ = "links"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    link_type: Mapped[str] = mapped_column(String(32), nullable=False, default="link")
    category: Mapped[str] = mapped_column(
        String(255), nullable=False, default="Ссылки для подготовки к ЕГЭ"
    )
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
