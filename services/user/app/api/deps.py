"""FastAPI dependency wiring: settings, session, current user and services."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    ForbiddenError,
    InvalidTokenError,
    UserNotFoundError,
)
from app.core.security import TokenDecodeError, decode_access_token
from app.db.session import get_session
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.user import UserService
from sfc_schemas.user import UserRole

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]


def get_user_repository(session: SessionDep) -> UserRepository:
    """The users repository bound to the request session."""
    return UserRepository(session)


UserRepositoryDep = Annotated[UserRepository, Depends(get_user_repository)]


def get_user_service(session: SessionDep) -> UserService:
    """Assemble the user service for the current request."""
    return UserService(UserRepository(session))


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
