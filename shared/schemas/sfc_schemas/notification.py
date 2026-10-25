"""Notification service request schemas (the contract auth/user send it)."""

from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from sfc_schemas.common import CONFIRMATION_CODE_PATTERN


class VerifyEmailNotification(BaseModel):
    """Ask the notification service to send an email-verification message.

    Used both for registration and for changing the account email — the
    ``code`` is the six-digit confirmation the user types back into the site.
    ``purpose`` picks the wording: a new account or a new address in the profile.
    """

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)
    purpose: Literal["register", "change_email"] = "register"


class PasswordResetNotification(BaseModel):
    """Ask the notification service to send a password-reset message."""

    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    code: str = Field(pattern=CONFIRMATION_CODE_PATTERN)
