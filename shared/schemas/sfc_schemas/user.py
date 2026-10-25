"""User-facing schemas shared between auth, user and downstream services."""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from sfc_schemas.common import CONFIRMATION_CODE_PATTERN, ORMModel


class UserRole(StrEnum):
    """Coarse access role attached to every user."""

    STUDENT = "student"
    TEACHER = "teacher"
    ADMIN = "admin"


class UserCreate(BaseModel):
    """Registration request payload."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=200)


class UserLogin(BaseModel):
    """Login request payload."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserSchema(ORMModel):
    """Public user representation returned by the API (never includes secrets)."""

    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime


class UserRoleUpdate(BaseModel):
    """Смена роли пользователя из админки. Роль одна (не набор), поэтому «снять
    роль» — это вернуть `student`: базовый уровень, с которым все и регистрируются."""

    role: UserRole


class UserPage(BaseModel):
    """Страница списка пользователей для админки: сами строки и сколько их всего
    по этому запросу (чтобы показать «ещё N» и не гадать по длине страницы)."""

    items: list[UserSchema]
    total: int


class UserUpdate(BaseModel):
    """Profile edit payload (user service). Only the display name is editable here.

    Email changes go through EmailChangeRequest (re-verification); the password
    is never edited through this schema.
    """

    full_name: str = Field(min_length=1, max_length=200)


class EmailChangeRequest(BaseModel):
    """Request to change the account email; triggers verification of the new one."""

    new_email: EmailStr


class VerifyEmailCodeRequest(BaseModel):
    """Confirm a registration email with the six-digit code sent to it."""

    email: EmailStr
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)


class ConfirmEmailCodeRequest(BaseModel):
    """Apply a pending email change with the six-digit code sent to the new address."""

    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)


class ResendVerificationRequest(BaseModel):
    """Ask the auth service to re-send the registration verification email."""

    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    """Ask the auth service to email a password-reset code."""

    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Set a new password using the six-digit code sent to the account email."""

    email: EmailStr
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)
    new_password: str = Field(min_length=8, max_length=128)
