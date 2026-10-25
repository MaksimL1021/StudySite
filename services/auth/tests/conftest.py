"""Shared test fixtures."""

import pytest
from app.core.config import Settings


@pytest.fixture
def settings() -> Settings:
    """Settings instance with throwaway secrets for tests."""
    return Settings(
        database_url="postgresql+asyncpg://test/test",
        secret_key="test-secret-key-do-not-use-in-prod",
    )
