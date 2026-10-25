"""Unit tests for password hashing and JWT helpers."""

from uuid import uuid4

import pytest
from app.core.config import Settings
from app.core.security import (
    ACCESS_TOKEN,
    REFRESH_TOKEN,
    TokenDecodeError,
    create_token_pair,
    decode_token,
    hash_password,
    verify_password,
)

from sfc_schemas.user import UserRole


def test_password_hash_roundtrip() -> None:
    hashed = hash_password("s3cret-password")
    assert hashed != "s3cret-password"
    assert verify_password("s3cret-password", hashed)
    assert not verify_password("wrong-password", hashed)


def test_token_pair_decodes_with_correct_type(settings: Settings) -> None:
    user_id = uuid4()
    pair = create_token_pair(user_id, UserRole.STUDENT, settings)

    access = decode_token(pair.access_token, ACCESS_TOKEN, settings)
    refresh = decode_token(pair.refresh_token, REFRESH_TOKEN, settings)

    assert access.sub == user_id
    assert access.role is UserRole.STUDENT
    assert refresh.type == REFRESH_TOKEN


def test_decode_rejects_wrong_token_type(settings: Settings) -> None:
    pair = create_token_pair(uuid4(), UserRole.STUDENT, settings)
    with pytest.raises(TokenDecodeError):
        decode_token(pair.access_token, REFRESH_TOKEN, settings)


def test_decode_rejects_tampered_token(settings: Settings) -> None:
    pair = create_token_pair(uuid4(), UserRole.STUDENT, settings)
    with pytest.raises(TokenDecodeError):
        decode_token(pair.access_token + "tampered", ACCESS_TOKEN, settings)
