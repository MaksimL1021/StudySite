"""One-time confirmation codes (email verification, password reset), in Redis.

A code is a six-digit number tied to a user id. It is single-use: a correct
guess deletes it. Verification and reset codes live under different key prefixes
so they can never be swapped. A wrong guess does NOT consume the code, so a typo
doesn't force the user to request a fresh one — but wrong guesses are counted,
and after `max_attempts` of them the code is thrown away. Without that counter a
six-digit code is simply brute-forced for as long as its TTL lasts.
"""

import secrets
from typing import Protocol
from uuid import UUID

from redis.asyncio import Redis

VERIFY_PREFIX = "auth:verify:"
RESET_PREFIX = "auth:reset:"


def generate_code() -> str:
    """Return a fresh six-digit numeric confirmation code (zero-padded)."""
    return f"{secrets.randbelow(1_000_000):06d}"


class CodeStore(Protocol):
    """Issues and verifies one-time confirmation codes tied to a user id."""

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        """Create a fresh code for the user and return it."""
        ...

    async def verify(self, user_id: UUID, code: str) -> bool:
        """Return True (and invalidate the code) if it matches, else False."""
        ...


class RedisCodeStore:
    """Redis-backed :class:`CodeStore`, scoped by a key prefix.

    Only one code is live per user per prefix: issuing again overwrites the
    previous one, so re-sending a verification email is safe.
    """

    def __init__(
        self, redis: Redis, key_prefix: str = VERIFY_PREFIX, max_attempts: int = 5
    ) -> None:
        self._redis = redis
        self._prefix = key_prefix
        self._max_attempts = max_attempts

    def _key(self, user_id: UUID) -> str:
        return self._prefix + str(user_id)

    def _attempts_key(self, user_id: UUID) -> str:
        return f"{self._prefix}attempts:{user_id}"

    async def issue(self, user_id: UUID, ttl_seconds: int) -> str:
        code = generate_code()
        await self._redis.set(self._key(user_id), code, ex=ttl_seconds)
        # Новый код получает свежий бюджет попыток: иначе прошлые промахи
        # съедали бы его ещё до первого ввода.
        await self._redis.delete(self._attempts_key(user_id))
        return code

    async def verify(self, user_id: UUID, code: str) -> bool:
        key = self._key(user_id)
        raw = await self._redis.get(key)
        if raw is None:
            return False
        stored = raw.decode() if isinstance(raw, bytes) else str(raw)
        # Constant-time compare so a wrong code leaks no timing signal.
        if not secrets.compare_digest(stored, code):
            await self._register_miss(user_id, key)
            return False
        await self._redis.delete(key, self._attempts_key(user_id))
        return True

    async def _register_miss(self, user_id: UUID, key: str) -> None:
        """Засчитать промах и выбросить код, если бюджет попыток исчерпан."""
        attempts_key = self._attempts_key(user_id)
        attempts = int(await self._redis.incr(attempts_key))
        if attempts == 1:
            # Счётчик живёт ровно столько же, сколько сам код: пережить его он
            # не должен, иначе следующий код окажется уже наполовину потрачен.
            ttl = int(await self._redis.ttl(key))
            if ttl > 0:
                await self._redis.expire(attempts_key, ttl)
        if attempts >= self._max_attempts:
            await self._redis.delete(key, attempts_key)
