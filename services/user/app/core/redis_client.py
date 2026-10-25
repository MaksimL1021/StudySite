"""Process-wide async Redis client, created lazily on first use."""

from functools import lru_cache

from redis.asyncio import Redis

from app.core.config import get_settings


@lru_cache
def get_redis() -> Redis:
    """Return the shared async Redis client."""
    return Redis.from_url(get_settings().redis_url)
