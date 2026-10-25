"""Auth HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated

from fastapi import APIRouter, Body, status

from app.api.deps import AdminDep, AuthServiceDep, CurrentUserDep, RateGuardDep
from app.core.rate_limit import LOGIN_EMAIL, LOGIN_IP
from sfc_schemas.common import ErrorResponse
from sfc_schemas.token import TokenPair
from sfc_schemas.user import AdminUserCreate, UserLogin, UserSchema

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/users",
    response_model=UserSchema,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
    },
)
async def create_student(
    data: AdminUserCreate, service: AuthServiceDep, admin: AdminDep
) -> UserSchema:
    """Завести ученика: почта, имя и пароль, который задал админ.

    Саморегистрации на площадке нет, поэтому это единственный способ появления
    аккаунта. Письма и кода подтверждения тут не бывает: пароль преподаватель
    передаёт ученику сам, а подтверждать почту нечем.

    Лимита попыток нет намеренно: маршрут закрыт ролью админа, а не открыт
    всем, как была открыта регистрация.
    """
    user = await service.create_student(data)
    return UserSchema.model_validate(user)


@router.post(
    "/login",
    response_model=TokenPair,
    responses={
        status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def login(data: UserLogin, service: AuthServiceDep, guard: RateGuardDep) -> TokenPair:
    """Authenticate with email and password and return a token pair.

    Лимит считается до проверки пароля и по двум ключам сразу: адрес отсекает
    перебор одного аккаунта, почта - перебор с разных адресов.
    """
    await guard.ip(LOGIN_IP)
    await guard.identity(LOGIN_EMAIL, data.email)
    return await service.authenticate(data)


@router.get("/me", response_model=UserSchema)
async def read_me(current_user: CurrentUserDep) -> UserSchema:
    """Return the currently authenticated user."""
    return UserSchema.model_validate(current_user)


@router.post(
    "/refresh",
    response_model=TokenPair,
    responses={status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse}},
)
async def refresh(
    service: AuthServiceDep, refresh_token: Annotated[str, Body(embed=True)]
) -> TokenPair:
    """Exchange a valid refresh token for a fresh token pair."""
    return await service.refresh(refresh_token)
