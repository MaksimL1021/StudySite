"""ProgressFlag ORM model — one toggled marker for a user in a course.

Deliberately generic: a marker is a ``(namespace, item_id)`` pair the user has
switched on. The service never interprets ``item_id`` — it is an opaque string
owned by the frontend content model. One row = one marker that is currently on;
clearing a marker deletes the row.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, UniqueConstraint, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ProgressFlag(Base):
    """A single on-marker: user ``user_id`` marked ``item_id`` under ``namespace``."""

    __tablename__ = "progress_flags"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", "namespace", "item_id", name="uq_progress_marker"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, index=True)
    course_id: Mapped[str] = mapped_column(String(64))
    namespace: Mapped[str] = mapped_column(String(32))
    item_id: Mapped[str] = mapped_column(String(128))
    # Insertion order — lets namespaces that care about order (e.g. favourites)
    # return their items oldest-first.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
