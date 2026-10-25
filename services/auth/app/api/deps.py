"""FastAPI dependency wiring: settings, db session, service and current user."""

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import InvalidTokenError, TooManyAttemptsError
from app.core.rate_limit import RateLimiter, RedisRateLimiter, Rule
from app.core.redis_client import get_redis
from app.core.security import ACCESS_TOKEN, TokenDecodeError, decode_token
from app.core.tokens import RESET_PREFIX, VERIFY_PREFIX, CodeStore, RedisCodeStore
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.auth import AuthService
from app.services.notification_client import HttpNotificationClient, NotificationClient

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_code_store(settings: SettingsDep) -> CodeStore:
    """Email-verification code store (overridable in tests)."""
    return RedisCodeStore(get_redis(), VERIFY_PREFIX, settings.code_max_attempts)


def get_reset_code_store(settings: SettingsDep) -> CodeStore:
    """Password-reset code store, on its own key namespace (overridable in tests)."""
    return RedisCodeStore(get_redis(), RESET_PREFIX, settings.code_max_attempts)


def get_rate_limiter() -> RateLimiter:
    """Счётчик попыток (подменяется в тестах)."""
    return RedisRateLimiter(get_redis())


RateLimiterDep = Annotated[RateLimiter, Depends(get_rate_limiter)]


def client_ip(request: Request) -> str:
    """IP клиента так, как его видит шлюз.

    Берём X-Real-IP: nginx ставит его сам из $remote_addr и затирает присланный
    клиентом (nginx/local.conf). X-Forwarded-For для лимита не годится: nginx
    ДОПИСЫВАЕТ свой адрес к тому, что прислал клиент, то есть левое значение в
    нём подделывается, и перебор просто менял бы его на каждом запросе.
    """
    forwarded = request.headers.get("x-real-ip")
    if forwarded:
        return forwarded
    return request.client.host if request.client else "unknown"


class RateGuard:
    """Проверка лимитов для текущего запроса.

    Отдельная зависимость, а не Depends на каждом роуте: лимит по почте
    считается от тела запроса, а тело разбирает уже сам обработчик.
    """

    def __init__(self, request: Request, limiter: RateLimiter, settings: Settings) -> None:
        self._request = request
        self._limiter = limiter
        self._enabled = settings.rate_limit_enabled

    async def ip(self, rule: Rule) -> None:
        """Засчитать попытку с адреса клиента."""
        await self._check(rule, client_ip(self._request))

    async def identity(self, rule: Rule, value: str) -> None:
        """Засчитать попытку по почте или id: перебор с разных адресов так не обойти."""
        await self._check(rule, value.strip().lower())

    async def _check(self, rule: Rule, key: str) -> None:
        if not self._enabled:
            return
        retry_after = await self._limiter.hit(key, rule)
        if retry_after:
            raise TooManyAttemptsError(retry_after)


def get_rate_guard(request: Request, limiter: RateLimiterDep, settings: SettingsDep) -> RateGuard:
    """Собрать проверку лимитов для запроса."""
    return RateGuard(request, limiter, settings)


RateGuardDep = Annotated[RateGuard, Depends(get_rate_guard)]


def get_notifier(settings: SettingsDep) -> NotificationClient:
    """Notification-service client (overridable in tests)."""
    return HttpNotificationClient(settings)


CodeStoreDep = Annotated[CodeStore, Depends(get_code_store)]
ResetCodeStoreDep = Annotated[CodeStore, Depends(get_reset_code_store)]
NotifierDep = Annotated[NotificationClient, Depends(get_notifier)]


def get_auth_service(
    session: SessionDep,
    settings: SettingsDep,
    codes: CodeStoreDep,
    reset_codes: ResetCodeStoreDep,
    notifier: NotifierDep,
) -> AuthService:
    """Assemble the auth service for the current request."""
    return AuthService(UserRepository(session), settings, codes, reset_codes, notifier)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


async def get_current_user(
    credentials: BearerDep, service: AuthServiceDep, settings: SettingsDep
) -> User:
    """Resolve and return the authenticated, active user from a Bearer access token."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        payload = decode_token(credentials.credentials, ACCESS_TOKEN, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc
    return await service.get_active_user(payload.sub)


CurrentUserDep = Annotated[User, Depends(get_current_user)]
