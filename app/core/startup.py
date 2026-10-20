"""Проверки при старте приложения.

Главная из них про SECRET_KEY: им подписана cookie сессии, поэтому с дефолтным
значением любой, кто читал этот репозиторий, подписывает себе сессию админа.
В разработке дефолт удобен, поэтому запрет включается вместе с DEBUG=False.
"""

import logging

from app.core.config import Settings

logger = logging.getLogger(__name__)

DEFAULT_SECRET_KEY = "change-me-in-production-please"


class InsecureConfigError(RuntimeError):
    """Конфигурация не годится для работы с настоящими пользователями."""


def check_secret_key(config: Settings) -> None:
    """Не дать подняться с дефолтным секретом вне разработки."""
    if config.SECRET_KEY != DEFAULT_SECRET_KEY:
        return
    if config.DEBUG:
        logger.warning(
            "SECRET_KEY остался дефолтным. Для прода задайте его в .env: "
            'python3 -c "import secrets; print(secrets.token_urlsafe(48))"'
        )
        return
    raise InsecureConfigError(
        "SECRET_KEY остался дефолтным. Задайте его в .env перед запуском с DEBUG=False."
    )
