"""Auth business logic. All authorization decisions live here, not in routes."""

from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    InactiveUserError,
    InvalidCredentialsError,
    InvalidTokenError,
)
from app.core.security import (
    REFRESH_TOKEN,
    TokenDecodeError,
    create_token_pair,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.user import UserRepository
from sfc_schemas.token import TokenPair
from sfc_schemas.user import AdminUserCreate, UserLogin


class AuthService:
    """Coordinates the user repository, security helpers and verification flow."""

    def __init__(self, users: UserRepository, settings: Settings) -> None:
        self._users = users
        self._settings = settings

    async def create_student(self, data: AdminUserCreate) -> User:
        """Завести ученика от имени админа: сразу подтверждённым и с его паролем.

        Это не регистрация: писем не шлём, кода не выдаём. На площадке, где
        аккаунты раздаёт преподаватель, подтверждать почту нечем, а аккаунт,
        которым нельзя войти, бессмыслен.
        """
        if await self._users.get_by_email(data.email) is not None:
            raise EmailAlreadyExistsError()
        return await self._users.create(
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
            is_verified=True,
        )

    async def authenticate(self, data: UserLogin) -> TokenPair:
        """Verify credentials and issue a token pair."""
        user = await self._users.get_by_email(data.email)
        if user is None or not verify_password(data.password, user.hashed_password):
            raise InvalidCredentialsError()
        if not user.is_active:
            raise InactiveUserError()
        return create_token_pair(user.id, user.role, self._settings)

    async def refresh(self, refresh_token: str) -> TokenPair:
        """Issue a new token pair from a valid refresh token."""
        try:
            payload = decode_token(refresh_token, REFRESH_TOKEN, self._settings)
        except TokenDecodeError as exc:
            raise InvalidTokenError(str(exc)) from exc
        user = await self._require_active_user(payload.sub)
        return create_token_pair(user.id, user.role, self._settings)

    async def get_active_user(self, user_id: UUID) -> User:
        """Return the active user for an already-validated token subject."""
        return await self._require_active_user(user_id)

    async def _require_active_user(self, user_id: UUID) -> User:
        """Load a user by id, rejecting unknown or disabled accounts."""
        user = await self._users.get_by_id(user_id)
        if user is None:
            raise InvalidTokenError("User no longer exists")
        if not user.is_active:
            raise InactiveUserError()
        return user
