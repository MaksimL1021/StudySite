"""
config.py — Конфигурация приложения.
Загружает настройки из переменных окружения и файла .env.
"""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


_BASE_DIR = Path(__file__).resolve().parents[2]
_DEFAULT_DB_PATH = (_BASE_DIR / "data" / "studysite.db").as_posix()


class Settings(BaseSettings):
    PROJECT_NAME: str = "Study App"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "change-me-in-production-please"
    DEBUG: bool = True
    STORAGE_BACKEND: str = "db"
    DATABASE_URL: str = f"sqlite:///{_DEFAULT_DB_PATH}"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)


settings = Settings()
