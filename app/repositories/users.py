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
    # Почта аккаунта: по ней входят те, кто зарегистрировался сам. Пустая строка
    # у аккаунтов, которые завёл админ до появления регистрации: они входят по
    # логину, и почты у них нет (в базе такой адрес лежит как NULL).
    email: str = ""
    # Подтверждена ли почта кодом. False закрывает вход, поэтому значение по
    # умолчанию True: аккаунт, созданный админом, подтверждать некому и нечем.
    # Саморегистрация ставит False явно.
    email_verified: bool = True


class UserRepository(Protocol):
    def list_users(self) -> list[UserData]: ...

    def get_user(self, username: str) -> UserData | None: ...

    def get_by_email(self, email: str) -> UserData | None: ...

    def create_user(self, data: UserData) -> UserData | None: ...

    def delete_user(self, username: str) -> bool: ...

    def set_password_hash(self, username: str, password_hash: str) -> bool: ...

    def set_email_verified(self, username: str, verified: bool) -> bool: ...

    def set_email(self, username: str, email: str) -> bool: ...

    def set_name(self, username: str, name: str) -> bool: ...
