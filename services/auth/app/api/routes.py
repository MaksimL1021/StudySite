"""Auth HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from typing import Annotated

from fastapi import APIRouter, Body, status

from app.api.deps import AuthServiceDep, CurrentUserDep, RateGuardDep
from app.core.rate_limit import (
    CODE_REQUEST_EMAIL,
    CODE_REQUEST_IP,
    CODE_SUBMIT_IP,
    LOGIN_EMAIL,
    LOGIN_IP,
    REGISTER_IP,
)
from sfc_schemas.common import ErrorResponse, MessageResponse
from sfc_schemas.token import TokenPair
from sfc_schemas.user import (
    ForgotPasswordRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    UserCreate,
    UserLogin,
    UserSchema,
    VerifyEmailCodeRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=UserSchema,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def register(data: UserCreate, service: AuthServiceDep, guard: RateGuardDep) -> UserSchema:
    """Register a new user (unverified) and email them a verification code."""
    await guard.ip(REGISTER_IP)
    user = await service.register(data)
    return UserSchema.model_validate(user)


@router.post(
    "/verify",
    response_model=MessageResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def verify_email(
    data: VerifyEmailCodeRequest, service: AuthServiceDep, guard: RateGuardDep
) -> MessageResponse:
    """Confirm an account from the six-digit code in the verification email."""
    await guard.ip(CODE_SUBMIT_IP)
    await service.verify_email(data.email, data.code)
    return MessageResponse(detail="Email verified. You can now sign in.")


@router.post("/resend-verification", response_model=MessageResponse)
async def resend_verification(
    data: ResendVerificationRequest, service: AuthServiceDep, guard: RateGuardDep
) -> MessageResponse:
    """Re-send the verification email (silent if the account is unknown/verified)."""
    await guard.ip(CODE_REQUEST_IP)
    await guard.identity(CODE_REQUEST_EMAIL, data.email)
    await service.resend_verification(data.email)
    return MessageResponse(detail="If the account needs verification, a new code was sent.")


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    data: ForgotPasswordRequest, service: AuthServiceDep, guard: RateGuardDep
) -> MessageResponse:
    """Email a password-reset code (silent if the account is unknown)."""
    await guard.ip(CODE_REQUEST_IP)
    await guard.identity(CODE_REQUEST_EMAIL, data.email)
    await service.request_password_reset(data.email)
    return MessageResponse(detail="If an account exists for this email, a reset code was sent.")


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def reset_password(
    data: ResetPasswordRequest, service: AuthServiceDep, guard: RateGuardDep
) -> MessageResponse:
    """Set a new password using the six-digit code from the reset email."""
    await guard.ip(CODE_SUBMIT_IP)
    await service.reset_password(data.email, data.code, data.new_password)
    return MessageResponse(detail="Password updated. You can now sign in.")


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
