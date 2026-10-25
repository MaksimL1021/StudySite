"""FastAPI dependency wiring: settings, session, current user id, service."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, InvalidTokenError
from app.core.security import TokenDecodeError, decode_access_token
from app.db.session import get_session
from app.repositories.announcement import AnnouncementRepository
from app.repositories.block import ContentBlockRepository
from app.repositories.task import ContentTaskRepository
from app.repositories.variant import VariantRepository
from app.repositories.video import VideoRepository
from app.services.announcement import AnnouncementService
from app.services.block import BlockService
from app.services.content import ContentService
from app.services.course_client import SingleCourseClient
from app.services.variant import VariantService
from app.services.video import VideoService
from sfc_schemas.token import TokenPayload
from sfc_schemas.user import UserRole

SettingsDep = Annotated[Settings, Depends(get_settings)]
SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer(auto_error=False)
BearerDep = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)]

# Кто правит контент: админ и его помощники (помощник = роль teacher). Роль уже
# едет в access-токене, так что проверка локальная, без похода в auth.
EDITOR_ROLES = frozenset({UserRole.ADMIN, UserRole.TEACHER})


def get_content_service(session: SessionDep, settings: SettingsDep) -> ContentService:
    """Assemble the content service for the current request."""
    return ContentService(ContentTaskRepository(session), ContentBlockRepository(session), settings)


ContentServiceDep = Annotated[ContentService, Depends(get_content_service)]


def get_block_service(session: SessionDep) -> BlockService:
    """Assemble the block-title service for the current request."""
    return BlockService(ContentBlockRepository(session), ContentTaskRepository(session))


BlockServiceDep = Annotated[BlockService, Depends(get_block_service)]


def get_announcement_service(session: SessionDep, settings: SettingsDep) -> AnnouncementService:
    """Assemble the announcement service for the current request."""
    return AnnouncementService(AnnouncementRepository(session), SingleCourseClient(settings))


AnnouncementServiceDep = Annotated[AnnouncementService, Depends(get_announcement_service)]


def get_variant_service(session: SessionDep, settings: SettingsDep) -> VariantService:
    """Assemble the variant service for the current request."""
    return VariantService(VariantRepository(session), settings)


VariantServiceDep = Annotated[VariantService, Depends(get_variant_service)]


def get_video_service(session: SessionDep, settings: SettingsDep) -> VideoService:
    """Assemble the video service for the current request."""
    return VideoService(VideoRepository(session), ContentTaskRepository(session), settings)


VideoServiceDep = Annotated[VideoService, Depends(get_video_service)]


def get_current_user(credentials: BearerDep, settings: SettingsDep) -> TokenPayload:
    """Decode the caller's Bearer access token (issued by auth) into its claims."""
    if credentials is None:
        raise InvalidTokenError("Not authenticated")
    try:
        return decode_access_token(credentials.credentials, settings)
    except TokenDecodeError as exc:
        raise InvalidTokenError(str(exc)) from exc


CurrentUserDep = Annotated[TokenPayload, Depends(get_current_user)]


def get_current_user_id(user: CurrentUserDep) -> UUID:
    """Resolve the caller's user id from a Bearer access token issued by auth."""
    return user.sub


CurrentUserIdDep = Annotated[UUID, Depends(get_current_user_id)]


def require_editor(user: CurrentUserDep) -> TokenPayload:
    """Gate: only an admin or an assistant (teacher) may change course content."""
    if user.role not in EDITOR_ROLES:
        raise ForbiddenError("Нужны права редактора")
    return user


EditorDep = Annotated[TokenPayload, Depends(require_editor)]


def require_admin(user: CurrentUserDep) -> TokenPayload:
    """Gate: удаление оставлено админу. Помощник (teacher) пишет и правит, но
    убрать объявление, которое уже прочитали ученики, может только админ."""
    if user.role is not UserRole.ADMIN:
        raise ForbiddenError("Удалять может только админ")
    return user


AdminDep = Annotated[TokenPayload, Depends(require_admin)]


async def require_course_access(course: str, user: CurrentUserDep) -> None:
    """Gate: курс открыт любому, кто вошёл.

    Это площадка одного курса: аккаунты раздаёт преподаватель, и раз аккаунт
    выдан, человек и есть ученик этого курса. Поэтому ни покупок, ни грантов
    доступа здесь нет, а вместе с ними нет и сервисов course, access, payment.
    Сам вход проверяет CurrentUserDep: без токена сюда не попасть.
    """
    return


CourseAccessDep = Annotated[None, Depends(require_course_access)]
