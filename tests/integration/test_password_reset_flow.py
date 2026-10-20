"""Сброс пароля по коду: от запроса кода до входа с новым паролем."""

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

_SENDER_LOGGER = "app.infrastructure.email.sender"


@pytest.fixture
def client(tmp_path: Path):
    original_database_url = settings.DATABASE_URL
    db_file = tmp_path / "password_reset_flow.db"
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


def _last_code(caplog) -> str:
    match = None
    for match in re.finditer(r"\b(\d{6})\b", caplog.text):
        pass
    assert match is not None, "код не попал в лог отправки"
    return match.group(1)


@pytest.fixture
def confirmed_user(client, caplog):
    """Подтверждённый аккаунт: ровно та точка, с которой начинается сброс."""
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(
            client,
            "/register",
            {"name": "Артём", "email": "student@mail.ru", "password": "secret123"},
        )
        post_form(client, "/verify", {"email": "student@mail.ru", "code": _last_code(caplog)})
    client.get("/logout")
    caplog.clear()
    return "student@mail.ru"


def test_reset_password_then_login(client, caplog, confirmed_user):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        requested = post_form(
            client, "/forgot-password", {"email": confirmed_user}, follow_redirects=False
        )
        assert requested.status_code == 302
        assert "Сброс пароля" in caplog.text
        code = _last_code(caplog)

    done = post_form(
        client,
        "/reset-password",
        {"email": confirmed_user, "code": code, "password": "newsecret1"},
        follow_redirects=False,
    )
    assert done.status_code == 302
    assert done.headers["location"] == "/login?reset=1"

    assert (
        post_form(
            client,
            "/login",
            {"username": confirmed_user, "password": "newsecret1"},
            follow_redirects=False,
        ).status_code
        == 302
    )
    client.get("/logout")
    # Старый пароль больше не подходит.
    assert (
        post_form(
            client,
            "/login",
            {"username": confirmed_user, "password": "secret123"},
            follow_redirects=False,
        ).status_code
        == 200
    )


def test_wrong_reset_code_keeps_old_password(client, caplog, confirmed_user):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(client, "/forgot-password", {"email": confirmed_user})

    rejected = post_form(
        client,
        "/reset-password",
        {"email": confirmed_user, "code": "000000", "password": "newsecret1"},
        follow_redirects=False,
    )

    assert rejected.status_code == 200
    assert "Код неверный" in rejected.text
    assert (
        post_form(
            client,
            "/login",
            {"username": confirmed_user, "password": "secret123"},
            follow_redirects=False,
        ).status_code
        == 302
    )


def test_short_password_is_refused(client, caplog, confirmed_user):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(client, "/forgot-password", {"email": confirmed_user})
        code = _last_code(caplog)

    refused = post_form(
        client,
        "/reset-password",
        {"email": confirmed_user, "code": code, "password": "short"},
        follow_redirects=False,
    )

    assert refused.status_code == 200
    assert "не короче 8" in refused.text


def test_reset_code_is_single_use(client, caplog, confirmed_user):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(client, "/forgot-password", {"email": confirmed_user})
        code = _last_code(caplog)

    post_form(
        client,
        "/reset-password",
        {"email": confirmed_user, "code": code, "password": "newsecret1"},
    )
    repeated = post_form(
        client,
        "/reset-password",
        {"email": confirmed_user, "code": code, "password": "othersecret1"},
        follow_redirects=False,
    )

    assert repeated.status_code == 200
    assert "Код неверный" in repeated.text


def test_unknown_email_sends_nothing_but_answers_the_same(client, caplog):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        response = post_form(
            client, "/forgot-password", {"email": "nobody@mail.ru"}, follow_redirects=False
        )

    assert response.status_code == 302
    assert response.headers["location"] == "/reset-password?email=nobody@mail.ru&sent=1"
    # Письма нет, но ответ такой же: по нему нельзя узнать, есть ли аккаунт.
    assert caplog.text == ""


def test_registration_code_does_not_work_as_reset_code(client, caplog):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(
            client,
            "/register",
            {"name": "Артём", "email": "other@mail.ru", "password": "secret123"},
        )
        registration_code = _last_code(caplog)

    refused = post_form(
        client,
        "/reset-password",
        {"email": "other@mail.ru", "code": registration_code, "password": "newsecret1"},
        follow_redirects=False,
    )

    assert refused.status_code == 200
    assert "Код неверный" in refused.text
