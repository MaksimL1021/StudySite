"""
config.py — Конфигурация приложения.
Загружает настройки из переменных окружения и файла .env.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Study App"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "change-me-in-production-please"
    DEBUG: bool = True
    STORAGE_BACKEND: str = "json"
    DATABASE_URL: str = "sqlite:///data/studysite.db"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)


settings = Settings()
