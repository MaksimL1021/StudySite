"""User-facing schemas shared between auth, user and downstream services."""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, Field

from sfc_schemas.common import ORMModel


class UserRole(StrEnum):
    """Coarse access role attached to every user."""

    STUDENT = "student"
    TEACHER = "teacher"
    ADMIN = "admin"


# Логин: латиница, цифры и `.`, `_`, `-`. Пробелов и кириллицы нет намеренно -
# логин диктуют вслух и набирают с телефона, а «ивaнов» со смешанными алфавитами
# превращается в вечное «не пускает, хотя всё верно».
USERNAME_PATTERN = r"^[a-z0-9][a-z0-9._-]{2,31}$"


class AdminUserCreate(BaseModel):
    """Админ заводит ученика сам: саморегистрации на площадке нет.

    Логин и пароль задаёт админ и передаёт их ученику лично. Почты у аккаунта
    нет вовсе: писем площадка не шлёт, подтверждать и восстанавливать нечего.
    """

    username: str = Field(pattern=USERNAME_PATTERN)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=200)


class UserLogin(BaseModel):
    """Login request payload.

    Длина пароля здесь не ограничена снизу намеренно: это проверка для создания
    аккаунта, а на входе она лишь мешает войти тем, чей пароль задан раньше или
    руками в базе. Короткий пароль всё равно не пройдёт проверку хэша, если он
    неверный, а если верный - человек должен попасть в свой аккаунт.
    """

    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class UserSchema(ORMModel):
    """Public user representation returned by the API (never includes secrets)."""

    id: UUID
    username: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class UserRoleUpdate(BaseModel):
    """Смена роли пользователя из админки. Роль одна (не набор), поэтому «снять
    роль» — это вернуть `student`: базовый уровень, с которым все и регистрируются."""

    role: UserRole


class UserPage(BaseModel):
    """Страница списка пользователей для админки: сами строки и сколько их всего
    по этому запросу (чтобы показать «ещё N» и не гадать по длине страницы)."""

    items: list[UserSchema]
    total: int


class UserUpdate(BaseModel):
    """Profile edit payload (user service). Only the display name is editable here."""

    full_name: str = Field(min_length=1, max_length=200)
