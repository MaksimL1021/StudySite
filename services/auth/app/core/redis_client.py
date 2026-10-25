"""Process-wide async Redis client, created lazily on first use.

Like the DB engine, the client is built on demand (not at import) so importing
the app never requires a live REDIS_URL — keeping tests and tooling cheap.
"""

from functools import lru_cache

from redis.asyncio import Redis

from app.core.config import get_settings


@lru_cache
def get_redis() -> Redis:
    """Return the shared async Redis client."""
    return Redis.from_url(get_settings().redis_url)
