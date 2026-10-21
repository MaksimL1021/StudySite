from pathlib import Path

import pytest

from app.application.auth.rate_limit import Rule, RateLimiter
from app.core.config import settings
from app.infrastructure.db.session import init_db, reset_db_engine_cache


@pytest.fixture
def limiter(tmp_path: Path):
    db_file = tmp_path / "test_rate_limit.db"
    previous_url = settings.DATABASE_URL
    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()
    try:
        yield RateLimiter()
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


RULE = Rule("test", limit=3, window_seconds=600)


def test_attempts_within_limit_are_allowed(limiter):
    assert [limiter.hit(RULE, "1.2.3.4") for _ in range(3)] == [0, 0, 0]


def test_attempt_over_limit_returns_seconds_to_wait(limiter):
    for _ in range(3):
        limiter.hit(RULE, "1.2.3.4")

    retry_after = limiter.hit(RULE, "1.2.3.4")

    assert 0 < retry_after <= RULE.window_seconds


def test_counters_are_separate_per_key(limiter):
    for _ in range(4):
        limiter.hit(RULE, "1.2.3.4")

    # Чужой адрес не должен страдать от перебора с соседнего.
    assert limiter.hit(RULE, "5.6.7.8") == 0


def test_counters_are_separate_per_rule(limiter):
    other = Rule("other", limit=1, window_seconds=600)
    for _ in range(4):
        limiter.hit(RULE, "1.2.3.4")

    assert limiter.hit(other, "1.2.3.4") == 0


def test_window_closes_and_counter_starts_over(limiter):
    expired = Rule("expired", limit=1, window_seconds=0)

    assert limiter.hit(expired, "1.2.3.4") == 0
    # Окно нулевой длины уже закрыто, поэтому следующая попытка открывает новое.
    assert limiter.hit(expired, "1.2.3.4") == 0


def test_disabled_limiter_never_blocks(tmp_path: Path, limiter):
    disabled = RateLimiter(enabled=False)

    assert [disabled.hit(RULE, "1.2.3.4") for _ in range(10)] == [0] * 10


def test_key_is_case_insensitive(limiter):
    for _ in range(3):
        limiter.hit(RULE, "Student@Mail.ru")

    # Почта в разном регистре это один и тот же аккаунт.
    assert limiter.hit(RULE, "student@mail.ru") > 0


def test_purge_expired_clears_closed_windows(limiter):
    limiter.hit(Rule("closed", limit=5, window_seconds=0), "1.2.3.4")
    limiter.hit(RULE, "1.2.3.4")

    assert limiter.purge_expired() == 1
