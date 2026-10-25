"""Password hashing and JWT helpers (framework-agnostic, no HTTP concerns)."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

import bcrypt
import jwt

from app.core.config import Settings
from sfc_schemas.token import TokenPair, TokenPayload
from sfc_schemas.user import UserRole

ACCESS_TOKEN = "access"
REFRESH_TOKEN = "refresh"


class TokenDecodeError(Exception):
    """Raised when a token cannot be decoded or fails validation."""


def hash_password(password: str) -> str:
    """Hash a plaintext password with bcrypt."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    """Check a plaintext password against its bcrypt hash."""
    return bcrypt.checkpw(password.encode(), hashed.encode())


def _encode(
    user_id: UUID, role: UserRole, token_type: str, ttl_minutes: int, settings: Settings
) -> str:
    """Encode a single JWT for the given subject and token type."""
    expires_at = datetime.now(UTC) + timedelta(minutes=ttl_minutes)
    claims = {
        "sub": str(user_id),
        "role": role.value,
        "type": token_type,
        "exp": int(expires_at.timestamp()),
    }
    return jwt.encode(claims, settings.secret_key, algorithm=settings.jwt_algorithm)


def create_token_pair(user_id: UUID, role: UserRole, settings: Settings) -> TokenPair:
    """Build matching access and refresh tokens for a user."""
    return TokenPair(
        access_token=_encode(
            user_id, role, ACCESS_TOKEN, settings.jwt_access_expire_minutes, settings
        ),
        refresh_token=_encode(
            user_id, role, REFRESH_TOKEN, settings.jwt_refresh_expire_minutes, settings
        ),
    )


def decode_token(token: str, expected_type: str, settings: Settings) -> TokenPayload:
    """Decode and validate a JWT, ensuring it is of the expected type."""
    try:
        raw = jwt.decode(token, settings.secret_key, algorithms=[settings.jwt_algorithm])
        payload = TokenPayload.model_validate(raw)
    except (jwt.PyJWTError, ValueError) as exc:
        raise TokenDecodeError("Could not validate token") from exc
    if payload.type != expected_type:
        raise TokenDecodeError("Unexpected token type")
    return payload
