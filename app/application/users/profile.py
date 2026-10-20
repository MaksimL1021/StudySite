"""Профиль: имя и смена почты с подтверждением кодом на новый адрес.

Смена почты устроена как в SFC: код уходит на НОВЫЙ адрес, и до ввода кода в
профиле остаётся прежняя почта. Иначе опечаткой в адресе человек отрезал бы
себе вход.

Логин аккаунта при смене почты не меняется: на него ссылаются сохранённые
ответы учеников (`user_page_states`). Вход по прежнему адресу при этом
закрывается, потому что `UserService` принимает логин только у аккаунтов, чья
почта ему равна (см. `_find_by_login`).
"""

from pydantic import BaseModel, EmailStr, ValidationError

from app.common.forms import RequiredText

from app.application.auth.codes import CodePurpose
from app.application.auth.mailer import AuthMailer
from app.application.users.services import UserService
from app.infrastructure.db.repositories.users_repo import normalize_email
from app.infrastructure.email.sender import EmailSendError


class NameForm(BaseModel):
    """Имя в профиле: не пустое и влезает в колонку."""

    name: RequiredText(128)  # type: ignore[valid-type]


class EmailForm(BaseModel):
    """Новый адрес почты."""

    email: EmailStr


class ProfileService:
    """Правка профиля: имя сразу, почта через код на новый адрес."""

    def __init__(self, users: UserService, mailer: AuthMailer) -> None:
        self._users = users
        self._mailer = mailer

    def rename(self, username: str, name: str) -> str:
        """Сменить имя. Вернуть текст ошибки или пустую строку."""
        try:
            form = NameForm(name=name)
        except ValidationError:
            return "Имя не может быть пустым."
        if not self._users.set_name(username, form.name):
            return "Не удалось сохранить имя."
        return ""

    def request_email_change(self, username: str, new_email: str) -> str:
        """Отправить код подтверждения на новый адрес."""
        try:
            form = EmailForm(email=new_email)
        except ValidationError:
            return "Проверьте адрес почты."
        address = normalize_email(str(form.email))

        user = self._users.get_user(username)
        if user is None:
            return "Аккаунт не найден."
        if user.email == address:
            return "Это уже ваша почта."
        taken = self._users.get_by_email(address)
        if taken is not None and taken.username != username:
            return "Эта почта занята другим аккаунтом."

        try:
            self._mailer.send_email_change_code(username, address, user.name)
        except EmailSendError:
            return "Не удалось отправить письмо с кодом. Попробуйте ещё раз."
        return ""

    def pending_email(self, username: str) -> str:
        """Адрес, на который отправлен ещё живой код (или пустая строка)."""
        return self._mailer.codes.pending_payload(username, CodePurpose.EMAIL_CHANGE) or ""

    def confirm_email_change(self, username: str, code: str) -> str:
        """Применить новый адрес по коду. Вернуть текст ошибки или пустую строку."""
        address = self._mailer.codes.verify(username, CodePurpose.EMAIL_CHANGE, code)
        if not address:
            return "Код неверный или устарел."
        taken = self._users.get_by_email(address)
        if taken is not None and taken.username != username:
            # Пока код ждал ввода, адрес успели зарегистрировать.
            return "Эта почта занята другим аккаунтом."
        if not self._users.set_email(username, address):
            return "Не удалось сохранить почту."
        self._users.mark_email_verified(username)
        return ""
