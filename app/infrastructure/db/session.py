from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def _normalized_db_url() -> str:
    return settings.DATABASE_URL


@lru_cache(maxsize=1)
def get_engine():
    return create_engine(_normalized_db_url(), echo=False, future=True)


@lru_cache(maxsize=1)
def get_session_factory():
    return sessionmaker(bind=get_engine(), autoflush=False, autocommit=False, future=True)


def reset_db_engine_cache() -> None:
    get_session_factory.cache_clear()
    get_engine.cache_clear()


def init_db() -> None:
    # Import models before metadata creation so table mappings are registered.
    from app.infrastructure.db import models  # noqa: F401

    Base.metadata.create_all(bind=get_engine())
