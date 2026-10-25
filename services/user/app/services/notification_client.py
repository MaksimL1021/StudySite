"""Client for the notification service — the only place user talks to it.

Kept behind a Protocol so profile logic can be unit-tested with a no-op fake.
Unlike registration, an email-change confirmation must actually reach the user,
so a delivery failure here surfaces as an error to the caller.
"""

from typing import Protocol

import httpx

from app.core.config import Settings
from sfc_schemas.notification import VerifyEmailNotification


class NotificationClient(Protocol):
    """Sends transactional emails through the notification service."""

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        """Ask the notification service to deliver an email-verification message."""
        ...


class HttpNotificationClient:
    """Talks to the notification service over HTTP."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.notification_url.rstrip("/")

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        payload = VerifyEmailNotification(
            email=email, full_name=full_name, code=code, purpose="change_email"
        )
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{self._base_url}/notifications/verify-email",
                json=payload.model_dump(),
            )
            response.raise_for_status()
