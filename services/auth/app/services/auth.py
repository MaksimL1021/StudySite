"""Auth business logic. All authorization decisions live here, not in routes."""

from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    EmailNotVerifiedError,
    InactiveUserError,
    InvalidCredentialsError,
    InvalidResetCodeError,
    InvalidTokenError,
    InvalidVerificationCodeError,
)
from app.core.security import (
    REFRESH_TOKEN,
    TokenDecodeError,
    create_token_pair,
    decode_token,
    hash_password,
    verify_password,
)
from app.core.tokens import CodeStore
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.notification_client import NotificationClient
from sfc_schemas.token import TokenPair
from sfc_schemas.user import UserCreate, UserLogin


class AuthService:
    """Coordinates the user repository, security helpers and verification flow."""

    def __init__(
        self,
        users: UserRepository,
        settings: Settings,
        codes: CodeStore,
        reset_codes: CodeStore,
        notifier: NotificationClient,
    ) -> None:
        self._users = users
        self._settings = settings
        self._codes = codes
        self._reset_codes = reset_codes
        self._notifier = notifier

    async def register(self, data: UserCreate) -> User:
        """Create a new (unverified) user and email them a verification code."""
        if await self._users.get_by_email(data.email) is not None:
            raise EmailAlreadyExistsError()
        user = await self._users.create(
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
        )
        await self._send_verification(user)
        return user

    async def verify_email(self, email: str, code: str) -> None:
        """Confirm an account from the six-digit code emailed at registration."""
        user = await self._users.get_by_email(email)
        if user is None or not await self._codes.verify(user.id, code):
            raise InvalidVerificationCodeError()
        if not user.is_verified:
            await self._users.mark_verified(user)

    async def resend_verification(self, email: str) -> None:
        """Re-send the verification email if the account exists and is unverified.

        Always returns silently so callers cannot probe which emails are
        registered (no account enumeration).
        """
        user = await self._users.get_by_email(email)
        if user is not None and not user.is_verified:
            await self._send_verification(user)

    async def request_password_reset(self, email: str) -> None:
        """Email a password-reset code if the account exists.

        Always returns silently so callers cannot probe which emails are
        registered (no account enumeration).
        """
        user = await self._users.get_by_email(email)
        if user is None:
            return
        ttl_seconds = self._settings.reset_ttl_minutes * 60
        code = await self._reset_codes.issue(user.id, ttl_seconds)
        await self._notifier.send_password_reset_email(
            email=user.email, full_name=user.full_name, code=code
        )

    async def reset_password(self, email: str, code: str, new_password: str) -> None:
        """Set a new password from a valid six-digit reset code."""
        user = await self._users.get_by_email(email)
        if user is None or not await self._reset_codes.verify(user.id, code):
            raise InvalidResetCodeError()
        await self._users.update_password(user, hash_password(new_password))

    async def authenticate(self, data: UserLogin) -> TokenPair:
        """Verify credentials and issue a token pair."""
        user = await self._users.get_by_email(data.email)
        if user is None or not verify_password(data.password, user.hashed_password):
            raise InvalidCredentialsError()
        if not user.is_active:
            raise InactiveUserError()
        if not user.is_verified:
            raise EmailNotVerifiedError()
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

    async def _send_verification(self, user: User) -> None:
        """Issue a fresh code and hand the email off to the notification service."""
        ttl_seconds = self._settings.verification_ttl_minutes * 60
        code = await self._codes.issue(user.id, ttl_seconds)
        await self._notifier.send_verification_email(
            email=user.email, full_name=user.full_name, code=code
        )
