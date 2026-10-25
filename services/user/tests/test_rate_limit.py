"""Unit tests for the attempt limiter and the email-change code budget."""

import uuid

import pytest
from app.core.rate_limit import RedisRateLimiter, Rule
from app.core.tokens import PendingEmailChange, RedisEmailChangeCodeStore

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


def _change() -> PendingEmailChange:
    return PendingEmailChange(user_id=uuid.uuid4(), new_email="new@example.com")


async def test_blocks_the_attempt_after_the_limit(redis: FakeRedis) -> None:
    limiter = RedisRateLimiter(redis)  # type: ignore[arg-type]
    for _ in range(RULE.limit):
        assert await limiter.hit("user-1", RULE) == 0

    assert await limiter.hit("user-1", RULE) == RULE.window_seconds
    # Соседний пользователь не расплачивается за чужие попытки.
    assert await limiter.hit("user-2", RULE) == 0


async def test_wrong_code_survives_a_typo(redis: FakeRedis) -> None:
    store = RedisEmailChangeCodeStore(redis, max_attempts=5)  # type: ignore[arg-type]
    change = _change()
    code = await store.issue(change, ttl_seconds=1800)

    assert await store.verify(change.user_id, "000000") is None
    assert await store.verify(change.user_id, code) == change


async def test_code_is_thrown_away_after_too_many_misses(redis: FakeRedis) -> None:
    store = RedisEmailChangeCodeStore(redis, max_attempts=3)  # type: ignore[arg-type]
    change = _change()
    code = await store.issue(change, ttl_seconds=1800)

    for _ in range(3):
        assert await store.verify(change.user_id, "000000") is None

    # Даже правильный код больше не подходит: перебор остановлен, нужен новый.
    assert await store.verify(change.user_id, code) is None


async def test_new_code_gets_a_fresh_budget(redis: FakeRedis) -> None:
    store = RedisEmailChangeCodeStore(redis, max_attempts=3)  # type: ignore[arg-type]
    change = _change()
    await store.issue(change, ttl_seconds=1800)
    for _ in range(2):
        await store.verify(change.user_id, "000000")

    code = await store.issue(change, ttl_seconds=1800)

    assert await store.verify(change.user_id, "000000") is None
    assert await store.verify(change.user_id, code) == change
