"""FastAPI dependency wiring: settings, session, current user and services."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    ForbiddenError,
    InvalidTokenError,
    TooManyAttemptsError,
    UserNotFoundError,
)
from app.core.rate_limit import RateLimiter, RedisRateLimiter, Rule
from app.core.redis_client import get_redis
from app.core.security import TokenDecodeError, decode_access_token
from app.core.tokens import EmailChangeCodeStore, RedisEmailChangeCodeStore
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.notification_client import HttpNotificationClient, NotificationClient
from app.services.user import UserService
from sfc_schemas.user import UserRole

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_rate_limiter() -> RateLimiter:
    """Счётчик попыток (подменяется в тестах)."""
    return RedisRateLimiter(get_redis())


RateLimiterDep = Annotated[RateLimiter, Depends(get_rate_limiter)]


class RateGuard:
    """Проверка лимитов для текущего запроса.

    Экраны смены почты доступны только вошедшему пользователю, поэтому ключ
    это его id: адрес клиента тут ничего не добавляет, а мобильный интернет
    сложил бы разных людей в один счётчик.
    """

    def __init__(self, limiter: RateLimiter, settings: Settings) -> None:
        self._limiter = limiter
        self._enabled = settings.rate_limit_enabled

    async def identity(self, rule: Rule, value: str) -> None:
        """Засчитать попытку по ключу пользователя."""
        if not self._enabled:
            return
        retry_after = await self._limiter.hit(value, rule)
        if retry_after:
            raise TooManyAttemptsError(retry_after)


def get_rate_guard(limiter: RateLimiterDep, settings: SettingsDep) -> RateGuard:
    """Собрать проверку лимитов для запроса."""
    return RateGuard(limiter, settings)


RateGuardDep = Annotated[RateGuard, Depends(get_rate_guard)]


def get_code_store(settings: SettingsDep) -> EmailChangeCodeStore:
    """Email-change code store (overridable in tests)."""
    return RedisEmailChangeCodeStore(get_redis(), settings.code_max_attempts)


def get_notifier(settings: SettingsDep) -> NotificationClient:
    """Notification-service client (overridable in tests)."""
    return HttpNotificationClient(settings)


CodeStoreDep = Annotated[EmailChangeCodeStore, Depends(get_code_store)]
NotifierDep = Annotated[NotificationClient, Depends(get_notifier)]


def get_user_repository(session: SessionDep) -> UserRepository:
    """The users repository bound to the request session."""
    return UserRepository(session)


UserRepositoryDep = Annotated[UserRepository, Depends(get_user_repository)]


def get_user_service(
    repo: UserRepositoryDep,
    settings: SettingsDep,
    codes: CodeStoreDep,
    notifier: NotifierDep,
) -> UserService:
    """Assemble the user service for the current request."""
    return UserService(repo, settings, codes, notifier)


UserServiceDep = Annotated[UserService, Depends(get_user_service)]


async def get_current_user(
    credentials: BearerDep, repo: UserRepositoryDep, settings: SettingsDep
) -> User:
    """Resolve the authenticated user from a Bearer access token issued by auth."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    user = await repo.get_by_id(payload.sub)
    if user is None:
        raise UserNotFoundError()
    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUserDep) -> User:
    """Гейт админки: раздавать роли может только админ.

    Помощник (teacher) правит контент, но права не раздаёт — иначе роль, выданная
    «на поправить задачи», превращается в полный доступ к платформе.
    """
    if user.role is not UserRole.ADMIN:
        raise ForbiddenError("Роли раздаёт только админ")
    return user


AdminDep = Annotated[User, Depends(require_admin)]
