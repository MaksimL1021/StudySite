"""Data-access layer for users — the only place that talks to the DB session."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    """CRUD access to the users table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_username(self, username: str) -> User | None:
        """Return the user with this username, or None."""
        result = await self._session.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with this id, or None."""
        return await self._session.get(User, user_id)

    async def create(self, *, username: str, hashed_password: str, full_name: str) -> User:
        """Persist a new user and return it populated with DB-side defaults."""
        user = User(username=username, hashed_password=hashed_password, full_name=full_name)
        self._session.add(user)
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update_password(self, user: User, hashed_password: str) -> User:
        """Persist a new password hash."""
        user.hashed_password = hashed_password
        await self._session.flush()
        await self._session.refresh(user)
        return user
