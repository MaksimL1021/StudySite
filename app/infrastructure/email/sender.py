"""Отправка письма по SMTP. Без настроенного релея письмо уходит в лог.

Режим без релея это не заглушка «на потом», а рабочий режим разработки: весь
флоу регистрации проходится локально, код виден в логе сервера. Поэтому пустой
SMTP_HOST не ошибка, но в лог пишется предупреждение, чтобы такое не осталось
незамеченным на проде.

Отправка синхронная (smtplib): страницы, которые её зовут, объявлены обычными
`def`, и FastAPI уводит их в пул потоков сам, поэтому цикл событий не стоит.
"""

import logging
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, parseaddr

from app.core.config import Settings, settings
from app.infrastructure.email.templates import RenderedEmail

logger = logging.getLogger(__name__)


class EmailSendError(Exception):
    """Письмо не удалось отдать релею."""


def _build_message(to: str, email: RenderedEmail, config: Settings) -> EmailMessage:
    message = EmailMessage()
    # Из SMTP_FROM берём только адрес (он обязан совпадать с учёткой релея),
    # а подпись всегда PRODUCT_NAME: так в поле «От кого» не появится мусор.
    _, address = parseaddr(config.SMTP_FROM)
    message["From"] = formataddr((config.PRODUCT_NAME, address))
    message["To"] = to
    message["Subject"] = email.subject
    message.set_content(email.text)
    message.add_alternative(email.html, subtype="html")
    return message


def send_email(to: str, email: RenderedEmail, config: Settings | None = None) -> None:
    """Отправить письмо. Поднимает EmailSendError, если релей не принял."""
    config = config or settings
    message = _build_message(to, email, config)

    if not config.SMTP_HOST:
        logger.warning(
            "SMTP не настроен, письмо не отправлено. Кому: %s. Тема: %s\n%s",
            to,
            email.subject,
            email.text,
        )
        return

    try:
        if config.SMTP_USE_TLS:
            client: smtplib.SMTP = smtplib.SMTP_SSL(config.SMTP_HOST, config.SMTP_PORT, timeout=15)
        else:
            client = smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15)
        with client:
            if config.SMTP_START_TLS and not config.SMTP_USE_TLS:
                client.starttls()
            if config.SMTP_USERNAME:
                client.login(config.SMTP_USERNAME, config.SMTP_PASSWORD)
            client.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        raise EmailSendError(str(exc)) from exc
