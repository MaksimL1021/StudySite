"""Ограничение числа попыток: защита от перебора пароля и шестизначных кодов.

Окно фиксированное: ключ живёт ровно `window_seconds` с первой попытки, и все
попытки внутри него считаются в один счётчик. Скользящее окно точнее, но дороже,
а нам нужно отсечь перебор, а не считать трафик с точностью до запроса.

Счётчики лежат в Redis, который уже обслуживает одноразовые коды (`tokens.py`),
то есть новой инфраструктуры лимит не требует.
"""

from dataclasses import dataclass
from typing import Protocol

from redis.asyncio import Redis

KEY_PREFIX = "auth:rl:"


@dataclass(frozen=True)
class Rule:
    """Сколько попыток за сколько секунд, и под каким именем они считаются.

    `name` попадает в ключ Redis, поэтому у каждого правила он свой: лимит на
    вход и лимит на запрос кода не должны расходовать общий счётчик.
    """

    name: str
    limit: int
    window_seconds: int


# Лимиты специально разные по «цене» действия для нападающего. Вход: пароль
# перебирают по одному адресу, поэтому жёстче всего ключ по почте. Запрос кода
# ещё и шлёт письмо живому человеку, поэтому три штуки в час на адрес.
LOGIN_IP = Rule("login-ip", limit=10, window_seconds=300)
LOGIN_EMAIL = Rule("login-email", limit=5, window_seconds=900)
REGISTER_IP = Rule("register-ip", limit=5, window_seconds=3600)
CODE_REQUEST_EMAIL = Rule("code-request-email", limit=3, window_seconds=3600)
CODE_REQUEST_IP = Rule("code-request-ip", limit=10, window_seconds=3600)
CODE_SUBMIT_IP = Rule("code-submit-ip", limit=10, window_seconds=900)


class RateLimiter(Protocol):
    """Считает попытки по ключу в пределах окна."""

    async def hit(self, key: str, rule: Rule) -> int:
        """Засчитать попытку; вернуть 0, если можно, иначе секунды до разблокировки."""
        ...


class RedisRateLimiter:
    """:class:`RateLimiter` на Redis."""

    def __init__(self, redis: Redis) -> None:
        self._redis = redis

    async def hit(self, key: str, rule: Rule) -> int:
        full_key = f"{KEY_PREFIX}{rule.name}:{key}"
        count = int(await self._redis.incr(full_key))
        ttl = int(await self._redis.ttl(full_key))
        if ttl < 0:
            # Либо это первая попытка, либо срок жизни ключа почему-то потерялся.
            # Без этого счётчик с потерянным TTL блокировал бы ключ навсегда.
            await self._redis.expire(full_key, rule.window_seconds)
            ttl = rule.window_seconds
        if count <= rule.limit:
            return 0
        return ttl
