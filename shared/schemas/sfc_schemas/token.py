"""JWT token schemas shared between auth and any service that validates tokens."""

from uuid import UUID

from pydantic import BaseModel

from sfc_schemas.user import UserRole


class TokenPair(BaseModel):
    """Access + refresh tokens returned by login and refresh endpoints."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    """Decoded JWT claims used by services to authorize a request."""

    sub: UUID
    role: UserRole
    exp: int
    type: str  # "access" | "refresh"
