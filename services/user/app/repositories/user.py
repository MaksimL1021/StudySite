"""Data-access layer for users — the only place that talks to the DB session."""

from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import ColumnElement

from app.models.user import User
from sfc_schemas.user import UserRole


def _search(query: str) -> list[ColumnElement[bool]]:
    """Условие поиска по почте и имени. Пустой запрос ничего не фильтрует."""
    needle = query.strip()
    if not needle:
        return []
    like = f"%{needle}%"
    return [or_(User.email.ilike(like), User.full_name.ilike(like))]


class UserRepository:
    """Read/update access to the profile columns of the users table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with this id, or None."""
        return await self._session.get(User, user_id)

    async def get_by_email(self, email: str) -> User | None:
        """Return the user with this email, or None."""
        result = await self._session.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def update_full_name(self, user: User, full_name: str) -> User:
        """Persist a new display name."""
        user.full_name = full_name
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update_email(self, user: User, email: str) -> User:
        """Persist a confirmed email change."""
        user.email = email
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def list_page(self, query: str, limit: int, offset: int) -> Sequence[User]:
        """Страница списка пользователей для админки.

        Порядок — сотрудники сверху (админы, потом помощники), дальше по дате
        регистрации, новые первыми: админка нужна ровно для того, чтобы видеть,
        у кого права, и выдавать их только что пришедшим.
        """
        role_rank = case(
            (User.role == UserRole.ADMIN, 0), (User.role == UserRole.TEACHER, 1), else_=2
        )
        result = await self._session.execute(
            select(User)
            .where(*_search(query))
            .order_by(role_rank, User.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return result.scalars().all()

    async def count(self, query: str) -> int:
        """Сколько пользователей попадает под этот поиск."""
        result = await self._session.execute(
            select(func.count()).select_from(User).where(*_search(query))
        )
        return int(result.scalar() or 0)

    async def update_role(self, user: User, role: UserRole) -> User:
        """Записать новую роль."""
        user.role = role
        await self._session.flush()
        await self._session.refresh(user)
        return user
