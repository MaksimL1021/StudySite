"""User HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import AdminDep, CurrentUserDep, UserServiceDep
from sfc_schemas.common import ErrorResponse
from sfc_schemas.user import UserPage, UserRoleUpdate, UserSchema, UserUpdate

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


# Админка «Пользователи»: список с поиском, выдача ролей и удаление. Только админ —
# помощник (teacher) правит контент, но права не раздаёт.


@router.get("/", response_model=UserPage)
async def list_users(
    admin: AdminDep,
    service: UserServiceDep,
    query: Annotated[str, Query(max_length=200)] = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> UserPage:
    """Страница списка пользователей: поиск по логину и имени, сотрудники сверху."""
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


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
    },
)
async def delete_user(user_id: UUID, admin: AdminDep, service: UserServiceDep) -> None:
    """Удалить пользователя. Себя удалить нельзя."""
    await service.delete_user(admin, user_id)
