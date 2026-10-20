from functools import lru_cache

from app.application.auth.mailer import AuthMailer
from app.application.auth.registration import RegistrationService
from app.application.links.services import LinkService
from app.application.tasks.services import TaskService
from app.application.variants.services import VariantService
from app.infrastructure.db.repositories.links_repo import DbLinkRepository
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.repositories.users_repo import DbUserRepository
from app.infrastructure.db.repositories.variants_repo import DbVariantRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.application.users.profile import ProfileService
from app.application.users.services import UserService
from app.core.config import settings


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


@lru_cache(maxsize=8)
def _registration_service_singleton(database_url: str) -> RegistrationService:
    # Ключ по адресу базы, как у сервиса пользователей: тесты подменяют базу на
    # временную, и синглтон без такого ключа держал бы соединение со старой.
    reset_db_engine_cache()
    init_db()
    return RegistrationService(
        users=UserService(repository=DbUserRepository()),
        mailer=AuthMailer(),
    )


def get_registration_service() -> RegistrationService:
    return _registration_service_singleton(settings.DATABASE_URL)


@lru_cache(maxsize=8)
def _profile_service_singleton(database_url: str) -> ProfileService:
    reset_db_engine_cache()
    init_db()
    return ProfileService(
        users=UserService(repository=DbUserRepository()),
        mailer=AuthMailer(),
    )


def get_profile_service() -> ProfileService:
    return _profile_service_singleton(settings.DATABASE_URL)
