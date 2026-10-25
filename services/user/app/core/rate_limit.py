"""Ограничение числа попыток: защита от перебора пароля и шестизначных кодов.

Окно фиксированное: ключ живёт ровно `window_seconds` с первой попытки, и все
попытки внутри него считаются в один счётчик. Скользящее окно точнее, но дороже,
а нам нужно отсечь перебор, а не считать трафик с точностью до запроса.

Счётчики лежат в Redis, который уже обслуживает одноразовые коды (`tokens.py`),
то есть новой инфраструктуры лимит не требует.

Модуль повторяет такой же в сервисе auth: сервисы здесь намеренно не делят код
(см. CLAUDE.md), общий у них только пакет схем.
"""

from dataclasses import dataclass
from typing import Protocol

from redis.asyncio import Redis

KEY_PREFIX = "user:rl:"


@dataclass(frozen=True)
class Rule:
    """Сколько попыток за сколько секунд, и под каким именем они считаются.

    `name` попадает в ключ Redis, поэтому у каждого правила он свой: лимит на
    вход и лимит на запрос кода не должны расходовать общий счётчик.
    """

    name: str
    limit: int
    window_seconds: int


# Смена почты идёт из личного кабинета, то есть пользователь уже вошёл: ключом
# служит его id, а не адрес. Запрос кода ещё и шлёт письмо, поэтому он жёстче.
EMAIL_CHANGE_REQUEST = Rule("email-change-request", limit=5, window_seconds=3600)
EMAIL_CHANGE_SUBMIT = Rule("email-change-submit", limit=10, window_seconds=900)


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
