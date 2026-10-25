"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the auth service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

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
    jwt_access_expire_minutes: int = 60
    jwt_refresh_expire_minutes: int = 43_200
    # Path prefix the service is mounted under behind the reverse proxy (e.g. "/api").
    # Lets FastAPI generate correct docs/openapi URLs. Empty when served at root.
    root_path: str = ""

    # Redis holds short-lived, one-time confirmation codes (user id -> 6-digit code).
    redis_url: str = "redis://localhost:6379/0"
    # How long a registration verification code stays valid.
    verification_ttl_minutes: int = 30
    # Password-reset codes are shorter-lived for security.
    reset_ttl_minutes: int = 15

    # Рубильник лимита попыток (вход, регистрация, коды). Сами лимиты заданы
    # правилами в core/rate_limit.py; эта переменная нужна, чтобы погасить
    # защиту на проде одной правкой .env, не дожидаясь деплоя, если она вдруг
    # начнёт мешать живым людям.
    rate_limit_enabled: bool = True
    # Сколько неверных попыток переживает один код, прежде чем его стирают.
    # Без этого шестизначный код перебирается в лоб, пока жив его TTL.
    code_max_attempts: int = 5

    # Where the notification service lives (auth POSTs it the email to send).
    notification_url: str = "http://localhost:8002"


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
