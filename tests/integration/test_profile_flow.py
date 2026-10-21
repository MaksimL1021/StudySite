"""Профиль: имя и смена почты с подтверждением кодом на новый адрес."""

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
    db_file = tmp_path / "profile_flow.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    _user_service_singleton.cache_clear()
    service_dependencies._registration_service_singleton.cache_clear()
    service_dependencies._profile_service_singleton.cache_clear()
    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        settings.DATABASE_URL = original_database_url
        reset_db_engine_cache()
        _user_service_singleton.cache_clear()
        service_dependencies._registration_service_singleton.cache_clear()
        service_dependencies._profile_service_singleton.cache_clear()


def _last_code(caplog) -> str:
    codes = re.findall(r"\b(\d{6})\b", caplog.text)
    assert codes, "код не попал в лог отправки"
    return codes[-1]


@pytest.fixture
def signed_in(client, caplog):
    """Вошедший подтверждённый аккаунт на почте old@mail.ru."""
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(
            client,
            "/register",
            {"name": "Артём", "email": "old@mail.ru", "password": "secret123"},
        )
        post_form(client, "/verify", {"email": "old@mail.ru", "code": _last_code(caplog)})
    caplog.clear()
    return "old@mail.ru"


def test_profile_requires_login(client):
    response = client.get("/profile", follow_redirects=False)

    assert response.status_code == 302
    assert response.headers["location"] == "/login"


def test_rename(client, signed_in):
    saved = post_form(client, "/profile/name", {"name": "Артём Л."}, follow_redirects=False)

    assert saved.status_code == 302
    assert "Артём Л." in client.get("/profile").text


def test_empty_name_is_refused(client, signed_in):
    refused = post_form(client, "/profile/name", {"name": "   "}, follow_redirects=False)

    assert refused.status_code == 200
    assert "Имя не может быть пустым" in refused.text


def test_email_change_needs_the_code(client, caplog, signed_in):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        requested = post_form(
            client, "/profile/email", {"email": "New@Mail.ru"}, follow_redirects=False
        )
        assert requested.status_code == 302
        # Письмо ушло на НОВЫЙ адрес и говорит именно о смене почты.
        assert "new@mail.ru" in caplog.text
        assert "меняете почту" in caplog.text
        code = _last_code(caplog)

    # Пока код не введён, в профиле прежний адрес.
    pending = client.get("/profile")
    assert "Код отправлен на new@mail.ru" in pending.text
    assert ">old@mail.ru<" in pending.text

    confirmed = post_form(client, "/profile/email/confirm", {"code": code}, follow_redirects=False)
    assert confirmed.status_code == 302
    assert ">new@mail.ru<" in client.get("/profile").text


def test_login_moves_to_the_new_address(client, caplog, signed_in):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(client, "/profile/email", {"email": "new@mail.ru"})
        post_form(client, "/profile/email/confirm", {"code": _last_code(caplog)})
    client.get("/logout")

    assert (
        post_form(
            client,
            "/login",
            {"username": "new@mail.ru", "password": "secret123"},
            follow_redirects=False,
        ).status_code
        == 302
    )
    client.get("/logout")
    # Прежний адрес больше не вход: от него человек как раз и ушёл.
    assert (
        post_form(
            client,
            "/login",
            {"username": "old@mail.ru", "password": "secret123"},
            follow_redirects=False,
        ).status_code
        == 200
    )


def test_wrong_code_keeps_the_old_address(client, caplog, signed_in):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        post_form(client, "/profile/email", {"email": "new@mail.ru"})

    refused = post_form(
        client, "/profile/email/confirm", {"code": "000000"}, follow_redirects=False
    )

    assert refused.status_code == 200
    assert "Код неверный" in refused.text
    assert ">old@mail.ru<" in client.get("/profile").text


def test_current_address_is_refused(client, signed_in):
    refused = post_form(client, "/profile/email", {"email": "old@mail.ru"}, follow_redirects=False)

    assert refused.status_code == 200
    assert "уже ваша почта" in refused.text


def test_address_of_another_account_is_refused(client, caplog, signed_in):
    with caplog.at_level(logging.WARNING, logger=_SENDER_LOGGER):
        # Второй аккаунт на том адресе, который хочет забрать первый.
        post_form(
            client,
            "/register",
            {"name": "Никита", "email": "taken@mail.ru", "password": "secret123"},
        )

    refused = post_form(
        client, "/profile/email", {"email": "taken@mail.ru"}, follow_redirects=False
    )

    assert refused.status_code == 200
    assert "занята другим аккаунтом" in refused.text
