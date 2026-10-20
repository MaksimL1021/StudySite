"""Связка «выдать код и отправить письмо»: одно место, где это делается.

Страницам не нужно знать ни про сроки жизни кодов, ни про шаблоны писем: они
зовут один метод и получают обратно факт отправки.

Ошибка отправки НЕ скрывается: если письмо не ушло, человек должен увидеть
«не получилось, попробуйте ещё раз», а не ждать код, которого не будет.
"""

from app.application.auth.codes import CodePurpose, CodeService
from app.core.config import Settings, settings
from app.infrastructure.email.sender import send_email
from app.infrastructure.email.templates import (
    render_password_reset_email,
    render_verification_email,
)


class AuthMailer:
    """Выдаёт код нужной цели и отправляет соответствующее письмо."""

    def __init__(self, codes: CodeService | None = None, config: Settings | None = None) -> None:
        self._config = config or settings
        self._codes = codes or CodeService(max_attempts=self._config.CODE_MAX_ATTEMPTS)

    @property
    def codes(self) -> CodeService:
        return self._codes

    def send_registration_code(self, username: str, email: str, full_name: str) -> None:
        """Код подтверждения почты при регистрации."""
        issued = self._codes.issue(
            username, CodePurpose.REGISTER, self._config.VERIFICATION_TTL_MINUTES
        )
        send_email(
            email,
            render_verification_email(
                full_name=full_name or email,
                code=issued.code,
                product_name=self._config.PRODUCT_NAME,
                ttl_minutes=issued.ttl_minutes,
                purpose="register",
            ),
            self._config,
        )

    def send_password_reset_code(self, username: str, email: str, full_name: str) -> None:
        """Код сброса пароля."""
        issued = self._codes.issue(username, CodePurpose.RESET, self._config.RESET_TTL_MINUTES)
        send_email(
            email,
            render_password_reset_email(
                full_name=full_name or email,
                code=issued.code,
                product_name=self._config.PRODUCT_NAME,
                ttl_minutes=issued.ttl_minutes,
            ),
            self._config,
        )

    def send_email_change_code(self, username: str, new_email: str, full_name: str) -> None:
        """Код подтверждения нового адреса. Сам адрес едет в payload кода:
        пока код не введён, в профиле остаётся прежняя почта."""
        issued = self._codes.issue(
            username,
            CodePurpose.EMAIL_CHANGE,
            self._config.EMAIL_CHANGE_TTL_MINUTES,
            payload=new_email,
        )
        send_email(
            new_email,
            render_verification_email(
                full_name=full_name or new_email,
                code=issued.code,
                product_name=self._config.PRODUCT_NAME,
                ttl_minutes=issued.ttl_minutes,
                purpose="change_email",
            ),
            self._config,
        )
