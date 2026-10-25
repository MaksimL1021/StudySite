"""Unit tests for the login attempt limiter.

Redis is replaced by an in-memory fake: мы проверяем нашу арифметику окна, а не
поведение самого Redis. Кодов подтверждения на площадке нет, поэтому и бюджета
попыток на код тоже: единственный лимит здесь про вход.
"""

import pytest
from app.core.rate_limit import RedisRateLimiter, Rule

RULE = Rule("test", limit=3, window_seconds=60)


class FakeRedis:
    """Минимальный Redis: строки, счётчики и TTL, которым управляет тест."""

    def __init__(self) -> None:
        self.values: dict[str, str] = {}
        self.ttls: dict[str, int] = {}

    async def incr(self, key: str) -> int:
        value = int(self.values.get(key, "0")) + 1
        self.values[key] = str(value)
        return value

    async def ttl(self, key: str) -> int:
        if key not in self.values:
            return -2
        return self.ttls.get(key, -1)

    async def expire(self, key: str, seconds: int) -> bool:
        if key not in self.values:
            return False
        self.ttls[key] = seconds
        return True

    async def set(self, key: str, value: str, ex: int | None = None) -> bool:
        self.values[key] = value
        if ex is not None:
            self.ttls[key] = ex
        return True

    async def get(self, key: str) -> str | None:
        return self.values.get(key)

    async def delete(self, *keys: str) -> int:
        removed = 0
        for key in keys:
            if self.values.pop(key, None) is not None:
                removed += 1
            self.ttls.pop(key, None)
        return removed


@pytest.fixture
def redis() -> FakeRedis:
    return FakeRedis()


async def test_allows_attempts_up_to_the_limit(redis: FakeRedis) -> None:
    limiter = RedisRateLimiter(redis)  # type: ignore[arg-type]

    assert [await limiter.hit("1.2.3.4", RULE) for _ in range(RULE.limit)] == [0, 0, 0]


async def test_blocks_the_attempt_after_the_limit(redis: FakeRedis) -> None:
    limiter = RedisRateLimiter(redis)  # type: ignore[arg-type]
    for _ in range(RULE.limit):
        await limiter.hit("1.2.3.4", RULE)

    # Ждать столько, сколько осталось жить окну: это уходит в Retry-After.
    assert await limiter.hit("1.2.3.4", RULE) == RULE.window_seconds


async def test_counts_keys_and_rules_apart(redis: FakeRedis) -> None:
    limiter = RedisRateLimiter(redis)  # type: ignore[arg-type]
    other = Rule("other", limit=3, window_seconds=60)
    for _ in range(RULE.limit):
        await limiter.hit("1.2.3.4", RULE)

    # Соседний адрес и соседнее правило не должны расплачиваться за чужие попытки.
    assert await limiter.hit("5.6.7.8", RULE) == 0
    assert await limiter.hit("1.2.3.4", other) == 0


async def test_restores_a_lost_expiry(redis: FakeRedis) -> None:
    """Счётчик без TTL блокировал бы ключ навсегда, поэтому срок проставляется заново."""
    limiter = RedisRateLimiter(redis)  # type: ignore[arg-type]
    await limiter.hit("1.2.3.4", RULE)
    key = next(iter(redis.values))
    del redis.ttls[key]

    await limiter.hit("1.2.3.4", RULE)

    assert redis.ttls[key] == RULE.window_seconds
