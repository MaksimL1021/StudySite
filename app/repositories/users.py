from dataclasses import dataclass
from typing import Protocol


@dataclass
class UserData:
    username: str
    password_hash: str
    name: str
    role: str
    created_by: str
    created_at: str


class UserRepository(Protocol):
    def list_users(self) -> list[UserData]:
        ...

    def get_user(self, username: str) -> UserData | None:
        ...

    def create_user(self, data: UserData) -> UserData | None:
        ...

    def delete_user(self, username: str) -> bool:
        ...
