"""
auth.py — Модуль аутентификации.
Работает в DB-only режиме для users/auth без изменения API функций.
"""

from dataclasses import dataclass, field
from functools import lru_cache

from app.application.users.services import UserService
from app.core.config import settings
from app.infrastructure.db.repositories.users_repo import DbUserRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.repositories.users import UserData


@dataclass
class UserRecord:
    username: str
    password_hash: str
    name: str = ""
    role: str = "user"  # "admin" or "user"
    created_by: str = ""  # username администратора, создавшего этого пользователя
    created_at: str = field(default="")
    email: str = ""
    email_verified: bool = True


def _to_record(data: UserData) -> UserRecord:
    return UserRecord(
        username=data.username,
        password_hash=data.password_hash,
        name=getattr(data, "name", ""),
        role=data.role,
        created_by=data.created_by,
        created_at=data.created_at,
        email=getattr(data, "email", ""),
        email_verified=getattr(data, "email_verified", True),
    )


@lru_cache(maxsize=8)
def _user_service_singleton(database_url: str) -> UserService:
    # Rebuild engine/session factory when DB URL changes between test runs.
    reset_db_engine_cache()
    init_db()
    return UserService(repository=DbUserRepository())


def _get_user_service() -> UserService:
    return _user_service_singleton(settings.DATABASE_URL)


def authenticate(login: str, password: str) -> UserRecord | None:
    """Проверить пару логин-пароль. `login` это логин аккаунта либо его почта."""
    user = _get_user_service().authenticate(login, password)
    return _to_record(user) if user else None


def get_user_by_email(email: str) -> UserRecord | None:
    user = _get_user_service().get_by_email(email)
    return _to_record(user) if user else None


def get_user(username: str) -> UserRecord | None:
    user = _get_user_service().get_user(username)
    return _to_record(user) if user else None


def create_user(
    username: str,
    password: str,
    name: str = "",
    role: str = "user",
    created_by: str = "",
    email: str = "",
    email_verified: bool = True,
) -> UserRecord | None:
    user = _get_user_service().create_user(
        username,
        password,
        name,
        role,
        created_by=created_by,
        email=email,
        email_verified=email_verified,
    )
    return _to_record(user) if user else None


def set_password(username: str, password: str) -> bool:
    return _get_user_service().set_password(username, password)


def mark_email_verified(username: str) -> bool:
    return _get_user_service().mark_email_verified(username)


def set_email(username: str, email: str) -> bool:
    return _get_user_service().set_email(username, email)


def delete_user(username: str, requester: str = "") -> bool:
    return _get_user_service().delete_user(username, requester=requester)


def list_users() -> list[UserRecord]:
    return [_to_record(user) for user in _get_user_service().list_users()]
