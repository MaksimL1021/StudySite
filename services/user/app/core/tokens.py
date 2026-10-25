"""One-time email-change codes, kept in Redis with a short TTL.

A six-digit code maps to the pending change (which user, which new email). It is
single-use: a correct guess deletes it. A wrong guess leaves it in place, so a
typo doesn't force the user to request a fresh code — but wrong guesses are
counted, and after `max_attempts` of them the code is thrown away. Without that
counter a six-digit code is simply brute-forced for as long as its TTL lasts.
"""

import json
import secrets
from dataclasses import dataclass
from typing import Protocol
from uuid import UUID

from redis.asyncio import Redis

_KEY_PREFIX = "user:email-change:"


@dataclass(frozen=True)
class PendingEmailChange:
    """The change a confirmation code stands for."""

    user_id: UUID
    new_email: str


def generate_code() -> str:
    """Return a fresh six-digit numeric confirmation code (zero-padded)."""
    return f"{secrets.randbelow(1_000_000):06d}"


class EmailChangeCodeStore(Protocol):
    """Issues and verifies one-time email-change codes, keyed by user id."""

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        """Create a fresh code for the pending change and return it."""
        ...

    async def verify(self, user_id: UUID, code: str) -> PendingEmailChange | None:
        """Return the pending change if the code matches (and invalidate it), else None."""
        ...


class RedisEmailChangeCodeStore:
    """Redis-backed :class:`EmailChangeCodeStore`.

    Only one pending change is live per user: issuing again overwrites the
    previous one, so re-requesting a change is safe.
    """

    def __init__(self, redis: Redis, max_attempts: int = 5) -> None:
        self._redis = redis
        self._max_attempts = max_attempts

    def _key(self, user_id: UUID) -> str:
        return _KEY_PREFIX + str(user_id)

    def _attempts_key(self, user_id: UUID) -> str:
        return f"{_KEY_PREFIX}attempts:{user_id}"

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        code = generate_code()
        payload = json.dumps({"code": code, "new_email": change.new_email})
        await self._redis.set(self._key(change.user_id), payload, ex=ttl_seconds)
        # Новый код получает свежий бюджет попыток: иначе прошлые промахи
        # съедали бы его ещё до первого ввода.
        await self._redis.delete(self._attempts_key(change.user_id))
        return code

    async def verify(self, user_id: UUID, code: str) -> PendingEmailChange | None:
        key = self._key(user_id)
        raw = await self._redis.get(key)
        if raw is None:
            return None
        try:
            data = json.loads(raw)
            stored_code = str(data["code"])
            new_email = str(data["new_email"])
        except (ValueError, KeyError, TypeError):
            return None
        # Constant-time compare so a wrong code leaks no timing signal.
        if not secrets.compare_digest(stored_code, code):
            await self._register_miss(user_id, key)
            return None
        await self._redis.delete(key, self._attempts_key(user_id))
        return PendingEmailChange(user_id=user_id, new_email=new_email)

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
