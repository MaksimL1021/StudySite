"""Data-access layer for users — the only place that talks to the DB session."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    """CRUD access to the users table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_email(self, email: str) -> User | None:
        """Return the user with this email, or None."""
        result = await self._session.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with this id, or None."""
        return await self._session.get(User, user_id)

    async def create(
        self, *, email: str, hashed_password: str, full_name: str, is_verified: bool = False
    ) -> User:
        """Persist a new user and return it populated with DB-side defaults."""
        user = User(
            email=email,
            hashed_password=hashed_password,
            full_name=full_name,
            is_verified=is_verified,
        )
        self._session.add(user)
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def mark_verified(self, user: User) -> User:
        """Flag the user's email as confirmed and persist the change."""
        user.is_verified = True
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update_password(self, user: User, hashed_password: str) -> User:
        """Persist a new password hash."""
        user.hashed_password = hashed_password
        await self._session.flush()
        await self._session.refresh(user)
        return user
