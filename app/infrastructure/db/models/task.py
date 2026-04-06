import uuid

from sqlalchemy import JSON, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class TaskOrm(Base):
    __tablename__ = "tasks"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    content_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    template_type: Mapped[str] = mapped_column(String(16), nullable=False)
    number: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    problem_number: Mapped[str] = mapped_column(String(16), nullable=False)
    text: Mapped[str] = mapped_column(String, nullable=False, default="")
    answer: Mapped[str] = mapped_column(String, nullable=False, default="")

    image_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    file_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    file_b_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[str] = mapped_column(String(32), nullable=False)
    updated_at: Mapped[str | None] = mapped_column(String(32), nullable=True)
    created_by: Mapped[str] = mapped_column(String(128), nullable=False, default="")

    mode: Mapped[str | None] = mapped_column(String(16), nullable=True, index=True)
    mode_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    collection_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    order_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    prompt_type: Mapped[str | None] = mapped_column(String(16), nullable=True)
    prompt_text: Mapped[str | None] = mapped_column(String, nullable=True)
    answer_kind: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    answer_payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
