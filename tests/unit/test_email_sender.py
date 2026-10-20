import logging

from app.core.config import Settings
from app.infrastructure.email.sender import send_email
from app.infrastructure.email.templates import (
    render_password_reset_email,
    render_verification_email,
)


def _config(**overrides) -> Settings:
    return Settings(SMTP_HOST="", PRODUCT_NAME="StudySite", **overrides)


def test_verification_email_mentions_code_and_ttl():
    email = render_verification_email(
        full_name="Никита", code="123456", product_name="StudySite", ttl_minutes=30
    )

    assert email.subject == "Подтвердите почту"
    assert "123456" in email.text
    assert "30 минут" in email.text
    assert "123456" in email.html


def test_reset_email_differs_from_verification():
    reset = render_password_reset_email(
        full_name="Никита", code="654321", product_name="StudySite", ttl_minutes=15
    )

    assert reset.subject == "Сброс пароля"
    assert "15 минут" in reset.text


def test_email_change_copy_is_about_changing_address():
    email = render_verification_email(
        full_name="Никита",
        code="111111",
        product_name="StudySite",
        ttl_minutes=30,
        purpose="change_email",
    )

    assert "меняете почту" in email.text


def test_without_smtp_host_email_goes_to_log(caplog):
    email = render_verification_email(
        full_name="Никита", code="424242", product_name="StudySite", ttl_minutes=30
    )

    with caplog.at_level(logging.WARNING):
        send_email("student@mail.ru", email, _config())

    assert "424242" in caplog.text
    assert "student@mail.ru" in caplog.text
