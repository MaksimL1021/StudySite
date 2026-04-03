"""
auth.py — Модуль аутентификации.
Поддерживает STORAGE_BACKEND=json|db для users/auth без изменения API функций.
"""

from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

from app.application.users.services import UserService
from app.core.config import settings
from app.infrastructure.db.repositories.users_repo import DbUserRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.infrastructure.json_store.users_repo import JsonUserRepository
from app.repositories.users import UserData

# Папка для локальных данных, которая игнорируется гитом
DATA_DIR = Path("data")
USERS_FILE = DATA_DIR / "users.json"

@dataclass
class UserRecord:
    username: str
    password_hash: str
    role: str = "user"       # "admin" or "user"
    created_by: str = ""     # username администратора, создавшего этого пользователя
    created_at: str = field(default="")


def _hash_password(password: str) -> str:
    return UserService.hash_password(password)


def _to_record(data: UserData) -> UserRecord:
    return UserRecord(
        username=data.username,
        password_hash=data.password_hash,
        role=data.role,
        created_by=data.created_by,
        created_at=data.created_at,
    )


@lru_cache(maxsize=8)
def _user_service_singleton(backend: str, database_url: str) -> UserService:
    if backend == "db":
        # Rebuild engine/session factory when DB URL changes between test runs.
        reset_db_engine_cache()
        init_db()
        return UserService(repository=DbUserRepository())

    return UserService(
        repository=JsonUserRepository(
            users_file_provider=lambda: USERS_FILE,
            data_dir_provider=lambda: DATA_DIR,
        )
    )


def _get_user_service() -> UserService:
    backend = (settings.STORAGE_BACKEND or "json").strip().lower()
    return _user_service_singleton(backend, settings.DATABASE_URL)


def authenticate(username: str, password: str) -> UserRecord | None:
    user = _get_user_service().authenticate(username, password)
    return _to_record(user) if user else None

def get_user(username: str) -> UserRecord | None:
    user = _get_user_service().get_user(username)
    return _to_record(user) if user else None

def create_user(username: str, password: str, role: str = "user", created_by: str = "") -> UserRecord | None:
    user = _get_user_service().create_user(username, password, role, created_by=created_by)
    return _to_record(user) if user else None

def delete_user(username: str, requester: str = "") -> bool:
    return _get_user_service().delete_user(username, requester=requester)

def list_users() -> list[UserRecord]:
    return [_to_record(user) for user in _get_user_service().list_users()]
