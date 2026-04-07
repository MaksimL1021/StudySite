import hashlib
from datetime import datetime

from app.repositories.users import UserData, UserRepository


class UserService:
    def __init__(self, repository: UserRepository):
        self._repository = repository

    @staticmethod
    def _now_str() -> str:
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    @staticmethod
    def hash_password(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()

    def _ensure_default_admin(self) -> None:
        if self._repository.get_user("admin"):
            return

        self._repository.create_user(
            UserData(
                username="admin",
                password_hash=self.hash_password("admin"),
                name="Администратор",
                role="admin",
                created_by="",
                created_at=self._now_str(),
            )
        )

    def authenticate(self, username: str, password: str) -> UserData | None:
        self._ensure_default_admin()
        user = self._repository.get_user(username)
        if not user:
            return None
        if user.password_hash != self.hash_password(password):
            return None
        return user

    def get_user(self, username: str) -> UserData | None:
        self._ensure_default_admin()
        return self._repository.get_user(username)

    def create_user(
        self, username: str, password: str, name: str = "", role: str = "user", created_by: str = ""
    ) -> UserData | None:
        self._ensure_default_admin()
        if self._repository.get_user(username):
            return None

        return self._repository.create_user(
            UserData(
                username=username,
                password_hash=self.hash_password(password),
                name=name,
                role=role,
                created_by=created_by,
                created_at=self._now_str(),
            )
        )

    def delete_user(self, username: str, requester: str = "") -> bool:
        self._ensure_default_admin()
        if username == "admin":
            return False

        user = self._repository.get_user(username)
        if not user:
            return False

        if user.created_by and user.created_by != requester:
            return False

        return self._repository.delete_user(username)

    def list_users(self) -> list[UserData]:
        self._ensure_default_admin()
        return self._repository.list_users()
