from functools import lru_cache

from app.application.links.services import LinkService
from app.application.tasks.services import TaskService
from app.application.variants.services import VariantService
from app.infrastructure.db.repositories.links_repo import DbLinkRepository
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.repositories.variants_repo import DbVariantRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache


@lru_cache(maxsize=1)
def _task_service_singleton() -> TaskService:
    reset_db_engine_cache()
    init_db()
    return TaskService(repository=DbTaskRepository())


def get_task_service() -> TaskService:
    return _task_service_singleton()


@lru_cache(maxsize=1)
def _link_service_singleton() -> LinkService:
    reset_db_engine_cache()
    init_db()
    return LinkService(repository=DbLinkRepository())


def get_link_service() -> LinkService:
    return _link_service_singleton()


@lru_cache(maxsize=1)
def _variant_service_singleton() -> VariantService:
    reset_db_engine_cache()
    init_db()
    return VariantService(repository=DbVariantRepository())


def get_variant_service() -> VariantService:
    return _variant_service_singleton()
