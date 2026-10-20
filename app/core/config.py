"""
config.py — Конфигурация приложения.
Загружает настройки из переменных окружения и файла .env.
"""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


_BASE_DIR = Path(__file__).resolve().parents[2]
_DEFAULT_DB_PATH = (_BASE_DIR / "data" / "studysite.db").as_posix()


class Settings(BaseSettings):
    PROJECT_NAME: str = "StudySite"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "change-me-in-production-please"
    DEBUG: bool = True
    DATABASE_URL: str = f"sqlite:///{_DEFAULT_DB_PATH}"

    # Имя, которым подписаны письма с кодами.
    PRODUCT_NAME: str = "StudySite"

    # SMTP-релей. Пустой SMTP_HOST это режим разработки: письмо не уходит никуда,
    # а печатается в лог вместе с кодом, чтобы флоу можно было пройти локально
    # без почтового сервера.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = False  # SMTPS, обычно порт 465
    SMTP_START_TLS: bool = True  # STARTTLS, обычно порт 587
    SMTP_FROM: str = "no-reply@localhost"

    # Сроки жизни кодов. Их же печатает письмо, поэтому менять надо здесь, а не
    # в тексте: шаблон берёт минуты отсюда.
    VERIFICATION_TTL_MINUTES: int = 30
    RESET_TTL_MINUTES: int = 15
    EMAIL_CHANGE_TTL_MINUTES: int = 30
    # Сколько неверных попыток переживает один код, прежде чем его выбросят.
    CODE_MAX_ATTEMPTS: int = 5

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)


settings = Settings()
