"""Data-access layer for progress flags — the only place that talks to the DB session."""

from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.progress_flag import ProgressFlag


class ProgressFlagRepository:
    """Read/write access to the progress_flags table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_course(self, user_id: UUID, course_id: str) -> Sequence[ProgressFlag]:
        """Return every marker the user has set in one course, oldest-first."""
        result = await self._session.execute(
            select(ProgressFlag)
            .where(ProgressFlag.user_id == user_id, ProgressFlag.course_id == course_id)
            .order_by(ProgressFlag.created_at)
        )
        return result.scalars().all()

    async def add(self, user_id: UUID, course_id: str, namespace: str, item_id: str) -> None:
        """Set a marker on. No-op if it already exists (unique marker)."""
        exists = await self._session.execute(
            select(ProgressFlag.id).where(
                ProgressFlag.user_id == user_id,
                ProgressFlag.course_id == course_id,
                ProgressFlag.namespace == namespace,
                ProgressFlag.item_id == item_id,
            )
        )
        if exists.first() is not None:
            return
        self._session.add(
            ProgressFlag(user_id=user_id, course_id=course_id, namespace=namespace, item_id=item_id)
        )
        await self._session.flush()

    async def remove(self, user_id: UUID, course_id: str, namespace: str, item_id: str) -> None:
        """Clear a marker. No-op if it was not set."""
        await self._session.execute(
            delete(ProgressFlag).where(
                ProgressFlag.user_id == user_id,
                ProgressFlag.course_id == course_id,
                ProgressFlag.namespace == namespace,
                ProgressFlag.item_id == item_id,
            )
        )
