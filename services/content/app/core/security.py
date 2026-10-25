"""Access-token decoding. The progress service only validates tokens auth issued."""

import jwt

from app.core.config import Settings
from sfc_schemas.token import TokenPayload

ACCESS_TOKEN = "access"


class TokenDecodeError(Exception):
    """Raised when a token cannot be decoded or fails validation."""


def decode_access_token(token: str, settings: Settings) -> TokenPayload:
    """Decode and validate an access JWT, rejecting other token types."""
    try:
        raw = jwt.decode(token, settings.secret_key, algorithms=[settings.jwt_algorithm])
        payload = TokenPayload.model_validate(raw)
    except (jwt.PyJWTError, ValueError) as exc:
        raise TokenDecodeError("Could not validate token") from exc
    if payload.type != ACCESS_TOKEN:
        raise TokenDecodeError("Unexpected token type")
    return payload
