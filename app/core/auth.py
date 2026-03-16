"""
auth.py — Модуль аутентификации (JSON-файл).
Хранит пользователей в JSON-файле data/users.json без необходимости полноценной БД.
Админ создаёт новых пользователей через панель управления.
"""

import hashlib
import json
from dataclasses import dataclass, field, asdict
from datetime import datetime
from pathlib import Path

# Папка для локальных данных, которая игнорируется гитом
DATA_DIR = Path("data")
USERS_FILE = DATA_DIR / "users.json"

@dataclass
class UserRecord:
    username: str
    password_hash: str
    role: str = "user"       # "admin" or "user"
    created_by: str = ""     # username администратора, создавшего этого пользователя
    created_at: str = field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S"))

def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def _load_users() -> dict[str, UserRecord]:
    if not USERS_FILE.exists():
        default_admin = UserRecord(
            username="admin",
            password_hash=_hash_password("admin"),
            role="admin",
        )
        DATA_DIR.mkdir(exist_ok=True)
        with open(USERS_FILE, "w", encoding="utf-8") as f:
            json.dump({"admin": asdict(default_admin)}, f, indent=4, ensure_ascii=False)
        return {"admin": default_admin}
    
    with open(USERS_FILE, "r", encoding="utf-8") as f:
        try:
            data = json.load(f)
            return {k: UserRecord(**v) for k, v in data.items()}
        except json.JSONDecodeError:
            return {}

def _save_users(users: dict[str, UserRecord]):
    DATA_DIR.mkdir(exist_ok=True)
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump({k: asdict(v) for k, v in users.items()}, f, indent=4, ensure_ascii=False)

def authenticate(username: str, password: str) -> UserRecord | None:
    users = _load_users()
    user = users.get(username)
    if user and user.password_hash == _hash_password(password):
        return user
    return None

def get_user(username: str) -> UserRecord | None:
    users = _load_users()
    return users.get(username)

def create_user(username: str, password: str, role: str = "user", created_by: str = "") -> UserRecord | None:
    users = _load_users()
    if username in users:
        return None
    user = UserRecord(
        username=username,
        password_hash=_hash_password(password),
        role=role,
        created_by=created_by,
    )
    users[username] = user
    _save_users(users)
    return user

def delete_user(username: str, requester: str = "") -> bool:
    users = _load_users()
    if username == "admin" or username not in users:
        return False
    user = users[username]
    if user.created_by and user.created_by != requester:
        return False
    del users[username]
    _save_users(users)
    return True

def list_users() -> list[UserRecord]:
    users = _load_users()
    return list(users.values())
