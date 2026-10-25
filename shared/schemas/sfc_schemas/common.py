"""Base schema building blocks reused across services."""

from pydantic import BaseModel, ConfigDict

# Regex for the six-digit numeric confirmation codes emailed for account
# verification, password reset and email change. Shared so every schema that
# validates one uses the exact same shape.
CONFIRMATION_CODE_PATTERN = r"^\d{6}$"


class ORMModel(BaseModel):
    """Base for response schemas built from SQLAlchemy ORM objects."""

    model_config = ConfigDict(from_attributes=True)


class ErrorResponse(BaseModel):
    """Uniform error body returned by every service's HTTPException handler."""

    detail: str


class MessageResponse(BaseModel):
    """Simple human-readable acknowledgement for actions with no resource body.

    Used by endpoints like email verification / resend where the meaningful
    result is "we did the thing", not an updated entity.
    """

    detail: str
