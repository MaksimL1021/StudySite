"""User HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import AdminDep, CurrentUserDep, RateGuardDep, UserServiceDep
from app.core.rate_limit import EMAIL_CHANGE_REQUEST, EMAIL_CHANGE_SUBMIT
from sfc_schemas.common import ErrorResponse, MessageResponse
from sfc_schemas.user import (
    ConfirmEmailCodeRequest,
    EmailChangeRequest,
    UserPage,
    UserRoleUpdate,
    UserSchema,
    UserUpdate,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserSchema)
async def read_me(current_user: CurrentUserDep) -> UserSchema:
    """Return the current user's profile."""
    return UserSchema.model_validate(current_user)


@router.patch("/me", response_model=UserSchema)
async def update_me(
    data: UserUpdate, current_user: CurrentUserDep, service: UserServiceDep
) -> UserSchema:
    """Update the current user's display name."""
    user = await service.update_name(current_user, data.full_name)
    return UserSchema.model_validate(user)


@router.post(
    "/me/email",
    response_model=MessageResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def request_email_change(
    data: EmailChangeRequest,
    current_user: CurrentUserDep,
    service: UserServiceDep,
    guard: RateGuardDep,
) -> MessageResponse:
    """Send a confirmation code to a new email; the change applies once confirmed."""
    await guard.identity(EMAIL_CHANGE_REQUEST, str(current_user.id))
    await service.request_email_change(current_user, data.new_email)
    return MessageResponse(detail="Confirmation code sent to the new address.")


@router.post(
    "/me/email/confirm",
    response_model=UserSchema,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def confirm_email_change(
    data: ConfirmEmailCodeRequest,
    current_user: CurrentUserDep,
    service: UserServiceDep,
    guard: RateGuardDep,
) -> UserSchema:
    """Apply the current user's pending email change from the six-digit code."""
    await guard.identity(EMAIL_CHANGE_SUBMIT, str(current_user.id))
    user = await service.confirm_email_change(current_user, data.code)
    return UserSchema.model_validate(user)


# Админка «Пользователи»: список с поиском и выдача ролей. Только админ —
# помощник (teacher) правит контент, но права не раздаёт.


@router.get("/", response_model=UserPage)
async def list_users(
    admin: AdminDep,
    service: UserServiceDep,
    query: Annotated[str, Query(max_length=200)] = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> UserPage:
    """Страница списка пользователей: поиск по почте и имени, сотрудники сверху."""
    return await service.list_users(query, limit, offset)


@router.patch(
    "/{user_id}/role",
    response_model=UserSchema,
    responses={
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
    },
)
async def set_user_role(
    user_id: UUID, data: UserRoleUpdate, admin: AdminDep, service: UserServiceDep
) -> UserSchema:
    """Выдать или снять роль. «Снять» — это вернуть `student`, базовый уровень."""
    user = await service.set_role(admin, user_id, data.role)
    return UserSchema.model_validate(user)
