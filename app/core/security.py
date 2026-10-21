"""Что защищает формы: адрес клиента, лимит попыток и CSRF-токен сессии.

Адрес нужен лимиту попыток, а за обратным прокси (nginx на проде) настоящий
адрес приходит заголовком. Доверять заголовку можно ТОЛЬКО за прокси, иначе его
подставит сам нападающий и обойдёт лимит, поэтому доверие включается явно
(`TRUST_PROXY_HEADERS` в .env) и по умолчанию выключено.
"""

import secrets
from functools import lru_cache

from fastapi import Request

from app.application.auth.rate_limit import RateLimiter, Rule
from app.core.config import settings
from app.infrastructure.db.session import init_db

_CSRF_SESSION_KEY = "csrf_token"
CSRF_FIELD = "csrf_token"


def client_ip(request: Request) -> str:
    """Адрес клиента: из заголовков прокси, если им разрешено верить."""
    if settings.TRUST_PROXY_HEADERS:
        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            # Первый адрес в цепочке это сам клиент.
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else ""


@lru_cache(maxsize=8)
def _limiter_singleton(database_url: str) -> RateLimiter:
    # Ключ по адресу базы и init_db здесь по той же причине, что у сервисов в
    # app/web/dependencies: лимит читает базу раньше, чем до неё доберётся
    # какой-нибудь сервис, а в тестах база подменяется на временную.
    init_db()
    return RateLimiter(enabled=settings.RATE_LIMIT_ENABLED)


def get_rate_limiter() -> RateLimiter:
    return _limiter_singleton(settings.DATABASE_URL)


def too_many_attempts(request: Request, *checks: tuple[Rule, str]) -> int:
    """Засчитать попытку по каждому правилу. Вернуть секунды блокировки или 0.

    Проверки идут ВСЕ, даже если первая уже сказала «нельзя»: иначе счётчик по
    почте не набирался бы, пока блокирует счётчик по адресу.
    """
    limiter = get_rate_limiter()
    retry_after = 0
    for rule, key in checks:
        blocked = limiter.hit(rule, key)
        retry_after = max(retry_after, blocked)
    return retry_after


def retry_message(retry_after_seconds: int) -> str:
    """Текст для экрана: сколько ждать до следующей попытки."""
    minutes = max(1, round(retry_after_seconds / 60))
    if minutes % 10 == 1 and minutes % 100 != 11:
        word = "минуту"
    elif 2 <= minutes % 10 <= 4 and not 12 <= minutes % 100 <= 14:
        word = "минуты"
    else:
        word = "минут"
    return f"Слишком много попыток. Попробуйте через {minutes} {word}."


def csrf_token(request: Request) -> str:
    """Токен формы, привязанный к сессии (создаётся при первом обращении)."""
    token = request.session.get(_CSRF_SESSION_KEY)
    if not token:
        token = secrets.token_urlsafe(32)
        request.session[_CSRF_SESSION_KEY] = token
    return token


def csrf_ok(request: Request, submitted: str) -> bool:
    """Сверить токен из формы с тем, что лежит в сессии."""
    expected = request.session.get(_CSRF_SESSION_KEY)
    if not expected or not submitted:
        return False
    return secrets.compare_digest(str(expected), str(submitted))
