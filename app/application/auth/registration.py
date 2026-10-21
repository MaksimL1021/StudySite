"""Саморегистрация: создать аккаунт, подтвердить почту кодом, сбросить пароль.

Флоу перенесён из SFC (services/auth/app/services/auth.py) и его правила
сохранены:

- регистрация создаёт НЕподтверждённый аккаунт и шлёт шестизначный код;
- вход закрыт, пока почта не подтверждена;
- повторная отправка и запрос сброса молчат о том, есть ли такой аккаунт: иначе
  форма превращается в способ проверять чужие адреса на регистрацию;
- аккаунт заводится под логином, равным почте: вход идёт по адресу, а логин
  остаётся внутренним ключом (на него ссылаются сохранённые ответы учеников).
"""

from dataclasses import dataclass

from pydantic import BaseModel, EmailStr, Field, ValidationError

from app.common.forms import RequiredText

from app.application.auth.codes import CodePurpose
from app.application.auth.mailer import AuthMailer
from app.application.users.services import UserService
from app.infrastructure.db.repositories.users_repo import normalize_email
from app.infrastructure.email.sender import EmailSendError
from app.repositories.users import UserData


class RegistrationForm(BaseModel):
    """Проверка полей формы регистрации. Границы те же, что в SFC."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: RequiredText(128)  # type: ignore[valid-type]


class NewPasswordForm(BaseModel):
    """Новый пароль при сбросе: границы те же, что при регистрации."""

    password: str = Field(min_length=8, max_length=128)


@dataclass(frozen=True)
class RegistrationResult:
    """Чем закончилась попытка регистрации.

    `email_taken` отличает «адрес занят» от прочих отказов: страница на этом
    предлагает подтвердить почту или войти, а не просто показывает ошибку.
    """

    user: UserData | None
    error: str = ""
    email_taken: bool = False


_INVALID_FORM = "Проверьте почту, имя и пароль: пароль не короче 8 символов."
_EMAIL_TAKEN = "Эта почта уже зарегистрирована."
_MAIL_FAILED = "Не удалось отправить письмо с кодом. Попробуйте ещё раз."


class RegistrationService:
    """Регистрация, подтверждение почты и сброс пароля."""

    def __init__(self, users: UserService, mailer: AuthMailer) -> None:
        self._users = users
        self._mailer = mailer

    def register(self, email: str, password: str, name: str) -> RegistrationResult:
        """Создать неподтверждённый аккаунт и отправить код на почту."""
        try:
            form = RegistrationForm(email=email, password=password, name=name)
        except ValidationError:
            return RegistrationResult(user=None, error=_INVALID_FORM)

        address = normalize_email(str(form.email))
        if self._users.get_by_email(address) or self._users.get_user(address):
            return RegistrationResult(user=None, error=_EMAIL_TAKEN, email_taken=True)

        user = self._users.create_user(
            username=address,
            password=form.password,
            name=form.name,
            role="user",
            created_by="",
            email=address,
            email_verified=False,
        )
        if user is None:
            return RegistrationResult(user=None, error=_EMAIL_TAKEN, email_taken=True)

        if not self._send_registration_code(user):
            return RegistrationResult(user=user, error=_MAIL_FAILED)
        return RegistrationResult(user=user)

    def resend_registration_code(self, email: str) -> None:
        """Отправить код заново. Молчит, если аккаунта нет или он уже подтверждён."""
        user = self._find(email)
        if user is not None and not user.email_verified:
            self._send_registration_code(user)

    def confirm_registration(self, email: str, code: str) -> UserData | None:
        """Подтвердить почту кодом. Вернуть аккаунт, чтобы вызывающий сразу его залогинил."""
        user = self._find(email)
        if user is None:
            return None
        if self._mailer.codes.verify(user.username, CodePurpose.REGISTER, code) is None:
            return None
        if not user.email_verified:
            self._users.mark_email_verified(user.username)
        return self._users.get_user(user.username)

    def request_password_reset(self, email: str) -> None:
        """Отправить код сброса. Молчит, если аккаунта с такой почтой нет."""
        user = self._find(email)
        if user is None or not user.email:
            return
        try:
            self._mailer.send_password_reset_code(user.username, user.email, user.name)
        except EmailSendError:
            # Про сбой релея человеку сказать нечего: форма и так молчит о том,
            # есть ли такой аккаунт. Причина остаётся в логе отправки.
            return

    def reset_password(self, email: str, code: str, new_password: str) -> str:
        """Задать новый пароль по коду. Вернуть текст ошибки или пустую строку."""
        try:
            form = NewPasswordForm(password=new_password)
        except ValidationError:
            return "Пароль должен быть не короче 8 символов."
        user = self._find(email)
        if user is None:
            return "Код неверный или устарел."
        if self._mailer.codes.verify(user.username, CodePurpose.RESET, code) is None:
            return "Код неверный или устарел."
        self._users.set_password(user.username, form.password)
        return ""

    def _find(self, email: str) -> UserData | None:
        address = normalize_email(email)
        if not address:
            return None
        return self._users.get_by_email(address) or self._users.get_user(address)

    def _send_registration_code(self, user: UserData) -> bool:
        try:
            self._mailer.send_registration_code(user.username, user.email, user.name)
        except EmailSendError:
            return False
        return True
