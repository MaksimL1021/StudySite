"""Проверки, общие для всех POST-форм входа, кодов и профиля.

Две штуки, и обе должны срабатывать ДО самого действия: токен формы (чужая
страница не должна отправлять формы за вошедшего человека) и лимит попыток
(пароль и шестизначный код иначе перебираются в лоб).
"""

from dataclasses import dataclass

from fastapi import Request

from app.application.auth.rate_limit import Rule
from app.core.security import client_ip, csrf_ok, retry_message, too_many_attempts

_STALE_FORM = "Страница устарела. Обновите её и попробуйте снова."


@dataclass(frozen=True)
class GuardResult:
    """Чем закончилась проверка: текст для экрана и статус ответа."""

    message: str = ""
    status_code: int = 200

    @property
    def blocked(self) -> bool:
        return bool(self.message)


def check_form(request: Request, submitted_token: str, *checks: tuple[Rule, str]) -> GuardResult:
    """Проверить токен формы и лимиты. Пустой результат значит «можно».

    Лимит считается ПОСЛЕ токена: иначе чужая страница расходовала бы чей-то
    бюджет попыток, даже не имея токена.
    """
    if not csrf_ok(request, submitted_token):
        return GuardResult(_STALE_FORM, 400)
    ip = client_ip(request)
    retry_after = too_many_attempts(request, *[(rule, key or ip) for rule, key in checks])
    if retry_after:
        return GuardResult(retry_message(retry_after), 429)
    return GuardResult()
