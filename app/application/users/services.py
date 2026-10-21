from dataclasses import replace
from datetime import datetime

from app.core.passwords import hash_password, needs_rehash, verify_password
from app.repositories.users import UserData, UserRepository


class UserService:
    def __init__(self, repository: UserRepository):
        self._repository = repository

    @staticmethod
    def _now_str() -> str:
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    @staticmethod
    def hash_password(password: str) -> str:
        return hash_password(password)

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

    def _find_by_login(self, login: str) -> UserData | None:
        """Найти аккаунт по логину, а если в строке есть «@», то и по почте.

        Логин саморегистрированного аккаунта это адрес, с которым он заведён, и
        при смене почты он НЕ меняется (на него ссылаются сохранённые ответы).
        Поэтому вход по логину принимается только у аккаунтов без почты (их
        завёл админ) и у тех, чья почта логину равна: иначе прежний адрес
        остался бы рабочим входом, хотя человек от него как раз и ушёл.

        Почту ищем только у строк с собакой: иначе поиск по адресу делался бы на
        каждую попытку входа старым логином, где его заведомо нет.
        """
        identifier = (login or "").strip()
        if not identifier:
            return None
        user = self._repository.get_user(identifier)
        if user and (not user.email or user.email == identifier.lower()):
            return user
        if "@" in identifier:
            return self._repository.get_by_email(identifier)
        return None

    def authenticate(self, login: str, password: str) -> UserData | None:
        """Проверить логин (или почту) с паролем.

        Подтверждение почты здесь НЕ проверяется: это отдельное решение, и
        вызывающий код должен отличать «неверный пароль» от «почта не
        подтверждена», иначе человеку нечего показать на экране входа.
        """
        self._ensure_default_admin()
        user = self._find_by_login(login)
        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None
        if needs_rehash(user.password_hash):
            # Пароль у нас в руках ровно один раз, в момент входа: только здесь
            # и можно заменить старый sha256 на bcrypt.
            fresh = hash_password(password)
            if self._repository.set_password_hash(user.username, fresh):
                user = replace(user, password_hash=fresh)
        return user

    def get_user(self, username: str) -> UserData | None:
        self._ensure_default_admin()
        return self._repository.get_user(username)

    def get_by_email(self, email: str) -> UserData | None:
        self._ensure_default_admin()
        return self._repository.get_by_email(email)

    def create_user(
        self,
        username: str,
        password: str,
        name: str = "",
        role: str = "user",
        created_by: str = "",
        email: str = "",
        email_verified: bool = True,
    ) -> UserData | None:
        self._ensure_default_admin()
        if self._repository.get_user(username):
            return None
        if email and self._repository.get_by_email(email):
            return None

        return self._repository.create_user(
            UserData(
                username=username,
                password_hash=self.hash_password(password),
                name=name,
                role=role,
                created_by=created_by,
                created_at=self._now_str(),
                email=email,
                email_verified=email_verified,
            )
        )

    def set_password(self, username: str, password: str) -> bool:
        return self._repository.set_password_hash(username, self.hash_password(password))

    def mark_email_verified(self, username: str) -> bool:
        return self._repository.set_email_verified(username, True)

    def set_email(self, username: str, email: str) -> bool:
        return self._repository.set_email(username, email)

    def set_name(self, username: str, name: str) -> bool:
        return self._repository.set_name(username, name)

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
