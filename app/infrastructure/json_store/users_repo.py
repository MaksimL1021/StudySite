import json
from dataclasses import asdict
from pathlib import Path
from typing import Callable

from app.repositories.users import UserData, UserRepository


class JsonUserRepository(UserRepository):
    def __init__(
        self,
        users_file_provider: Callable[[], Path],
        data_dir_provider: Callable[[], Path],
    ):
        self._users_file_provider = users_file_provider
        self._data_dir_provider = data_dir_provider

    def _load(self) -> dict[str, UserData]:
        users_file = self._users_file_provider()
        if not users_file.exists():
            return {}

        with users_file.open("r", encoding="utf-8") as file:
            try:
                raw = json.load(file)
            except json.JSONDecodeError:
                return {}

        return {key: UserData(
            username=value["username"],
            password_hash=value["password_hash"],
            name=value.get("name", ""),
            role=value["role"],
            created_by=value["created_by"],
            created_at=value["created_at"],
        ) for key, value in raw.items()}

    def _save(self, users: dict[str, UserData]) -> None:
        data_dir = self._data_dir_provider()
        users_file = self._users_file_provider()
        data_dir.mkdir(exist_ok=True)
        with users_file.open("w", encoding="utf-8") as file:
            json.dump(
                {key: asdict(value) for key, value in users.items()},
                file,
                indent=4,
                ensure_ascii=False,
            )

    def list_users(self) -> list[UserData]:
        return list(self._load().values())

    def get_user(self, username: str) -> UserData | None:
        users = self._load()
        return users.get(username)

    def create_user(self, data: UserData) -> UserData | None:
        users = self._load()
        if data.username in users:
            return None

        users[data.username] = data
        self._save(users)
        return data

    def delete_user(self, username: str) -> bool:
        users = self._load()
        if username not in users:
            return False

        del users[username]
        self._save(users)
        return True
