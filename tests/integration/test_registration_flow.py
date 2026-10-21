"""Флоу саморегистрации целиком: заведение аккаунта, код из письма, вход."""

import logging
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main
from app.core.auth import _user_service_singleton
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies
from tests.helpers import post_form


@pytest.fixture
def client(tmp_path: Path):
    original_database_url = settings.DATABASE_URL
    db_file = tmp_path / "registration_flow.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    _user_service_singleton.cache_clear()
    service_dependencies._registration_service_singleton.cache_clear()
    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        settings.DATABASE_URL = original_database_url
        reset_db_engine_cache()
        _user_service_singleton.cache_clear()
        service_dependencies._registration_service_singleton.cache_clear()


def _register(client: TestClient, caplog, email: str = "student@mail.ru") -> str:
    """Зарегистрировать аккаунт и вернуть код, который ушёл бы письмом.

    Без настроенного SMTP отправка пишет письмо в лог, оттуда и берём код: это
    тот же путь, которым код читают при локальной разработке.
    """
    with caplog.at_level(logging.WARNING, logger="app.infrastructure.email.sender"):
        response = post_form(
            client,
            "/register",
            {"name": "Артём", "email": email, "password": "secret123"},
            follow_redirects=False,
        )
    assert response.status_code == 302
    match = re.search(r"\b(\d{6})\b", caplog.text)
    assert match is not None, "код не попал в лог отправки"
    return match.group(1)


def test_register_then_verify_then_login(client, caplog):
    code = _register(client, caplog)

    # Пароль верный, но почта не подтверждена: вход закрыт.
    blocked = post_form(
        client,
        "/login",
        {"username": "student@mail.ru", "password": "secret123"},
        follow_redirects=False,
    )
    assert blocked.status_code == 200
    assert "Почта не подтверждена" in blocked.text
    assert "/verify?email=student@mail.ru" in blocked.text

    confirmed = post_form(
        client,
        "/verify",
        {"email": "student@mail.ru", "code": code},
        follow_redirects=False,
    )
    assert confirmed.status_code == 302
    # Подтверждение сразу логинит: закрытая страница открывается без формы входа.
    assert client.get("/numbers", follow_redirects=False).status_code == 200

    client.get("/logout")
    allowed = post_form(
        client,
        "/login",
        {"username": "student@mail.ru", "password": "secret123"},
        follow_redirects=False,
    )
    assert allowed.status_code == 302


def test_email_case_is_ignored(client, caplog):
    code = _register(client, caplog, email="Student@Mail.RU")

    confirmed = post_form(
        client,
        "/verify",
        {"email": "STUDENT@mail.ru", "code": code},
        follow_redirects=False,
    )
    assert confirmed.status_code == 302

    login = post_form(
        client,
        "/login",
        {"username": "student@MAIL.ru", "password": "secret123"},
        follow_redirects=False,
    )
    assert login.status_code == 302


def test_wrong_code_does_not_confirm(client, caplog):
    code = _register(client, caplog)

    rejected = post_form(
        client,
        "/verify",
        {"email": "student@mail.ru", "code": "000000"},
        follow_redirects=False,
    )
    assert rejected.status_code == 200
    assert "Код неверный" in rejected.text

    # Промах не сжёг код: верный ввод всё ещё проходит.
    assert (
        post_form(
            client,
            "/verify",
            {"email": "student@mail.ru", "code": code},
            follow_redirects=False,
        ).status_code
        == 302
    )


def test_code_is_single_use(client, caplog):
    code = _register(client, caplog)
    post_form(client, "/verify", {"email": "student@mail.ru", "code": code})
    client.get("/logout")

    repeated = post_form(
        client,
        "/verify",
        {"email": "student@mail.ru", "code": code},
        follow_redirects=False,
    )
    assert repeated.status_code == 200
    assert "Код неверный" in repeated.text


def test_resend_issues_a_new_code(client, caplog):
    first = _register(client, caplog)

    with caplog.at_level(logging.WARNING, logger="app.infrastructure.email.sender"):
        caplog.clear()
        resent = post_form(
            client,
            "/verify/resend",
            {"email": "student@mail.ru"},
            follow_redirects=False,
        )
    assert resent.status_code == 302
    second = re.search(r"\b(\d{6})\b", caplog.text).group(1)

    assert (
        post_form(
            client,
            "/verify",
            {"email": "student@mail.ru", "code": first},
            follow_redirects=False,
        ).status_code
        == 200
    )
    assert (
        post_form(
            client,
            "/verify",
            {"email": "student@mail.ru", "code": second},
            follow_redirects=False,
        ).status_code
        == 302
    )


def test_resend_is_silent_for_unknown_email(client):
    response = post_form(
        client,
        "/verify/resend",
        {"email": "nobody@mail.ru"},
        follow_redirects=False,
    )

    # Форма не должна отличать «нет такого аккаунта» от «код отправлен»:
    # иначе ею проверяют чужие адреса на регистрацию.
    assert response.status_code == 302
    assert response.headers["location"] == "/verify?email=nobody@mail.ru&sent=1"


def test_duplicate_registration_is_refused(client, caplog):
    _register(client, caplog)

    again = post_form(
        client,
        "/register",
        {"name": "Артём", "email": "student@mail.ru", "password": "secret123"},
        follow_redirects=False,
    )

    assert again.status_code == 200
    assert "уже зарегистрирована" in again.text


def test_invalid_form_is_refused(client):
    for payload in (
        {"name": "Артём", "email": "not-an-email", "password": "secret123"},
        {"name": "Артём", "email": "student@mail.ru", "password": "short"},
        {"name": "", "email": "student@mail.ru", "password": "secret123"},
        # Имя из одних пробелов: длину проходит, а в базу ушло бы пустым.
        {"name": "   ", "email": "student@mail.ru", "password": "secret123"},
    ):
        response = post_form(client, "/register", payload, follow_redirects=False)
        assert response.status_code == 200
        assert "Проверьте почту" in response.text


def test_existing_accounts_still_log_in_by_username(client):
    # Старые аккаунты заводил админ, почты у них нет: вход по логину остаётся.
    response = post_form(
        client,
        "/login",
        {"username": "admin", "password": "admin"},
        follow_redirects=False,
    )

    assert response.status_code == 302
