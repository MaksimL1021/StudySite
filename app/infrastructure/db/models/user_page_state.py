from sqlalchemy import JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class UserPageStateOrm(Base):
    __tablename__ = "user_page_states"

    username: Mapped[str] = mapped_column(String(320), primary_key=True)
    page_path: Mapped[str] = mapped_column(String(512), primary_key=True)
    state: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    updated_at: Mapped[str] = mapped_column(String(32), nullable=False)
