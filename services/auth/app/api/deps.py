"""FastAPI dependency wiring: settings, db session, service and current user."""

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, InvalidTokenError, TooManyAttemptsError
from app.core.rate_limit import RateLimiter, RedisRateLimiter, Rule
from app.core.redis_client import get_redis
from app.core.security import ACCESS_TOKEN, TokenDecodeError, decode_token
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.auth import AuthService
from sfc_schemas.user import UserRole

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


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


def get_auth_service(session: SessionDep, settings: SettingsDep) -> AuthService:
    """Assemble the auth service for the current request."""
    return AuthService(UserRepository(session), settings)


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


def require_admin(user: CurrentUserDep) -> User:
    """Гейт админки: заводить аккаунты может только админ.

    Помощник (teacher) правит контент, но людей не заводит: роль, выданная «на
    поправить задачи», иначе превращается в право раздавать доступ к курсу.
    """
    if user.role is not UserRole.ADMIN:
        raise ForbiddenError("Аккаунты заводит только админ")
    return user


AdminDep = Annotated[User, Depends(require_admin)]
