"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the user service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared with the auth service: same DB (users table) and same JWT secret,
    # so access tokens issued by auth validate here without a network hop.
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
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Redis holds one-time email-change codes (user id -> 6-digit code + new email).
    redis_url: str = "redis://localhost:6379/0"
    email_change_ttl_minutes: int = 30

    # Рубильник лимита попыток: гасится правкой .env, без ожидания деплоя.
    rate_limit_enabled: bool = True
    # Сколько неверных попыток переживает код смены почты, прежде чем его стирают.
    code_max_attempts: int = 5

    # Notification service (sends the "confirm your new email" message).
    notification_url: str = "http://localhost:8002"


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
