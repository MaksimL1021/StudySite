from functools import lru_cache

from app.application.links.services import LinkService
from app.application.tasks.services import TaskService
from app.application.variants.services import VariantService
from app.core.config import settings
from app.infrastructure.db.repositories.links_repo import DbLinkRepository
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.repositories.variants_repo import DbVariantRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.infrastructure.json_store.links_repo import JsonLinkRepository
from app.infrastructure.json_store.tasks_repo import JsonTaskRepository
from app.infrastructure.json_store.variants_repo import JsonVariantRepository


@lru_cache(maxsize=1)
def _task_service_singleton() -> TaskService:
    backend = (settings.STORAGE_BACKEND or "json").strip().lower()
    if backend == "db":
        reset_db_engine_cache()
        init_db()
        return TaskService(repository=DbTaskRepository())
    return TaskService(repository=JsonTaskRepository())


def get_task_service() -> TaskService:
    return _task_service_singleton()


@lru_cache(maxsize=1)
def _link_service_singleton() -> LinkService:
    backend = (settings.STORAGE_BACKEND or "json").strip().lower()
    if backend == "db":
        reset_db_engine_cache()
        init_db()
        return LinkService(repository=DbLinkRepository())
    return LinkService(repository=JsonLinkRepository())


def get_link_service() -> LinkService:
    return _link_service_singleton()


@lru_cache(maxsize=1)
def _variant_service_singleton() -> VariantService:
    backend = (settings.STORAGE_BACKEND or "json").strip().lower()
    if backend == "db":
        reset_db_engine_cache()
        init_db()
        return VariantService(repository=DbVariantRepository())
    return VariantService(repository=JsonVariantRepository())


def get_variant_service() -> VariantService:
    return _variant_service_singleton()
