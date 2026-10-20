"""Тексты писем с кодами: чистые функции без ввода-вывода, их легко тестировать.

Перенесено из SFC (services/notification/app/services/templates.py), палитра там
и здесь одна и та же, так что письма сразу в стиле сайта.

Вёрстка намеренно почтовая: таблицы вместо сеток, стили только инлайн, никаких
веб-шрифтов (почтовые клиенты выбрасывают <style> и внешние шрифты). Код стоит
блоком «строки кода» на зелёном, срок жизни подписан комментарием. Кнопок нет:
код вводят на той странице, которая у человека уже открыта.
"""

from dataclasses import dataclass
from html import escape
from typing import Literal

# Палитра сайта, повторяет app/static/css/main.css.
_GREEN = "#2f5a43"
_GRAPHITE = "#18231d"
_TEXT = "#3b463f"
_MUTED = "#999999"

_FONT = "Inter,'SF Pro Text',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
_MONO = "'SF Mono',SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace"

VerifyPurpose = Literal["register", "change_email"]


@dataclass(frozen=True)
class RenderedEmail:
    """A ready-to-send message: subject plus plain-text and HTML bodies."""

    subject: str
    text: str
    html: str


@dataclass(frozen=True)
class _Copy:
    """Everything that differs between the messages; the layout is shared."""

    subject: str
    title: str
    intro: str
    ignore: str
    variable: str
    ttl_minutes: int


def plural_minutes(n: int) -> str:
    """Склонение минут по-русски: 1 минуту, 2 минуты, 5 минут."""
    if n % 10 == 1 and n % 100 != 11:
        word = "минуту"
    elif 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        word = "минуты"
    else:
        word = "минут"
    return f"{n} {word}"


def _render(copy: _Copy, *, full_name: str, code: str, brand: str) -> RenderedEmail:
    ttl = f"Код действует {plural_minutes(copy.ttl_minutes)}."
    greeting = f"Здравствуйте, {full_name}!"

    text = f"{greeting}\n\n{copy.intro}\n\n{code}\n\n{ttl} {copy.ignore}\n\n{brand}\n"

    safe_code = escape(code)
    ttl_comment = escape(f"# код действует {plural_minutes(copy.ttl_minutes)}")

    html = f"""\
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>{escape(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{safe_code}. {escape(ttl)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff">
<tr><td align="center" style="padding:36px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:470px;font-family:{_FONT};color:{_GRAPHITE}">
  <tr><td style="font-size:26px;font-weight:700;line-height:1.15">{escape(copy.title)}</td></tr>
  <tr><td style="padding-top:10px;font-size:15px;line-height:1.55;color:{_TEXT}">{escape(greeting)} {escape(copy.intro)}</td></tr>
  <tr><td style="padding-top:24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{_GREEN};border-radius:16px">
      <tr><td style="padding:20px 22px;font-family:{_MONO}">
        <div style="font-size:13px;color:#a9c4b4">{ttl_comment}</div>
        <div style="padding-top:8px;font-size:15px;color:#e8eee9"><span style="color:#cfe0d6">{copy.variable}</span> = <span style="font-size:30px;font-weight:700;color:#ffffff;letter-spacing:4px">{safe_code}</span></div>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding-top:22px;font-size:13px;line-height:1.5;color:{_MUTED}">{escape(copy.ignore)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
"""

    return RenderedEmail(subject=copy.subject, text=text, html=html)


def render_verification_email(
    *,
    full_name: str,
    code: str,
    product_name: str,
    ttl_minutes: int,
    purpose: VerifyPurpose = "register",
) -> RenderedEmail:
    """Build the "confirm your email" message for registration or email change."""
    if purpose == "change_email":
        intro = (
            "Вы меняете почту в профиле. Введите этот код на сайте, чтобы подтвердить новый адрес."
        )
        ignore = "Если вы не меняли почту, просто проигнорируйте письмо."
    else:
        intro = (
            "Остался один шаг до входа в личный кабинет. Введите этот код на странице регистрации."
        )
        ignore = "Если вы не регистрировались, просто проигнорируйте письмо."

    copy = _Copy(
        subject="Подтвердите почту",
        title="Подтвердите почту",
        intro=intro,
        ignore=ignore,
        variable="confirm_code",
        ttl_minutes=ttl_minutes,
    )
    return _render(copy, full_name=full_name, code=code, brand=product_name)


def render_password_reset_email(
    *, full_name: str, code: str, product_name: str, ttl_minutes: int
) -> RenderedEmail:
    """Build the "reset your password" message."""
    copy = _Copy(
        subject="Сброс пароля",
        title="Сброс пароля",
        intro="Вы запросили новый пароль. Введите этот код на сайте, чтобы задать его.",
        ignore="Если вы не запрашивали сброс, ничего не делайте: пароль останется прежним.",
        variable="reset_code",
        ttl_minutes=ttl_minutes,
    )
    return _render(copy, full_name=full_name, code=code, brand=product_name)
