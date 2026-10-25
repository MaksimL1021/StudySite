"""Client for the notification service — the only place auth talks to it.

Kept behind a Protocol so the auth service can be unit-tested with a no-op fake
and so a delivery failure never blocks the surrounding operation (registration
still succeeds; the user can request a fresh link).
"""

import logging
from typing import Protocol

import httpx

from app.core.config import Settings
from sfc_schemas.notification import PasswordResetNotification, VerifyEmailNotification

logger = logging.getLogger(__name__)


class NotificationClient(Protocol):
    """Sends transactional emails through the notification service."""

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        """Ask the notification service to deliver an email-verification message."""
        ...

    async def send_password_reset_email(self, *, email: str, full_name: str, code: str) -> None:
        """Ask the notification service to deliver a password-reset message."""
        ...


class HttpNotificationClient:
    """Talks to the notification service over HTTP."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.notification_url.rstrip("/")

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        payload = VerifyEmailNotification(email=email, full_name=full_name, code=code)
        await self._post("/notifications/verify-email", payload.model_dump(), email)

    async def send_password_reset_email(self, *, email: str, full_name: str, code: str) -> None:
        payload = PasswordResetNotification(email=email, full_name=full_name, code=code)
        await self._post("/notifications/reset-password", payload.model_dump(), email)

    async def _post(self, path: str, json: dict[str, str], recipient: str) -> None:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(f"{self._base_url}{path}", json=json)
                response.raise_for_status()
        except httpx.HTTPError:
            # Never fail the caller because email delivery hiccuped — the user
            # can always request a fresh link. Just make the failure visible in logs.
            logger.exception("Failed to deliver %s to %s", path, recipient)
