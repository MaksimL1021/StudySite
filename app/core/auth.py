"""
auth.py — Модуль аутентификации (in-memory).
Хранит пользователей в словаре без БД. Админ создаёт новых
пользователей через панель управления.
"""

import hashlib
import secrets
from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class UserRecord:
    username: str
    password_hash: str
    role: str = "user"       # "admin" or "user"
    created_by: str = ""     # username администратора, создавшего этого пользователя
    created_at: datetime = field(default_factory=datetime.now)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


# ── In-memory user store ──
_users: dict[str, UserRecord] = {
    "admin": UserRecord(
        username="admin",
        password_hash=_hash_password("admin"),
        role="admin",
    ),
}


def authenticate(username: str, password: str) -> UserRecord | None:
    """Return the user if credentials are valid, else None."""
    user = _users.get(username)
    if user and user.password_hash == _hash_password(password):
        return user
    return None


def get_user(username: str) -> UserRecord | None:
    return _users.get(username)


def create_user(username: str, password: str, role: str = "user", created_by: str = "") -> UserRecord | None:
    """Create a new user. Returns None if username already taken."""
    if username in _users:
        return None
    user = UserRecord(
        username=username,
        password_hash=_hash_password(password),
        role=role,
        created_by=created_by,
    )
    _users[username] = user
    return user


def delete_user(username: str, requester: str = "") -> bool:
    """Delete a user. Only the admin who created the user can delete them."""
    if username == "admin" or username not in _users:
        return False
    user = _users[username]
    if user.created_by and user.created_by != requester:
        return False
    del _users[username]
    return True


def list_users() -> list[UserRecord]:
    return list(_users.values())
