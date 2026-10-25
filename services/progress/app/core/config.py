"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the progress service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the progress service owns the ``progress_flags`` table).
    database_url: str
    # Потолок соединений с базой на процесс: pool_size + max_overflow. Базу делят
    # все сервисы, поэтому сумма потолков должна влезать в её max_connections
    # (100): семь сервисов с базой по 10 = 70, остальное остаётся миграциям,
    # бэкапу и ручному psql.
    db_pool_size: int = 5
    db_max_overflow: int = 5
    # Не держим соединение в пуле дольше получаса: так из него уходят те, что
    # молча умерли на стороне сети или постгреса.
    db_pool_recycle: int = 1800
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
