"""Защита форм: токен сессии и лимит попыток на входе и запросе кодов."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main
from app.core.auth import _user_service_singleton
from app.core.config import settings
from app.core.security import _limiter_singleton
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies
from tests.helpers import csrf_for, login, post_form


@pytest.fixture
def client(tmp_path: Path):
    original_database_url = settings.DATABASE_URL
    db_file = tmp_path / "form_protection.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    _user_service_singleton.cache_clear()
    _limiter_singleton.cache_clear()
    service_dependencies._registration_service_singleton.cache_clear()
    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        settings.DATABASE_URL = original_database_url
        reset_db_engine_cache()
        _user_service_singleton.cache_clear()
        _limiter_singleton.cache_clear()
        service_dependencies._registration_service_singleton.cache_clear()


def test_login_without_token_is_refused(client):
    # Форма без токена это запрос с чужой страницы: пароль даже не проверяется.
    response = client.post(
        "/login", data={"username": "admin", "password": "admin"}, follow_redirects=False
    )

    assert response.status_code == 400
    assert "Страница устарела" in response.text


def test_login_with_someone_elses_token_is_refused(client):
    stolen = csrf_for(client, "/login")
    other_browser = TestClient(main.app)

    response = other_browser.post(
        "/login",
        data={"username": "admin", "password": "admin", "csrf_token": stolen},
        follow_redirects=False,
    )

    assert response.status_code == 400


def test_registration_without_token_is_refused(client):
    response = client.post(
        "/register",
        data={"name": "Артём", "email": "student@mail.ru", "password": "secret123"},
        follow_redirects=False,
    )

    assert response.status_code == 400


def test_password_guessing_gets_blocked(client):
    # Бюджет по логину это пять попыток за пятнадцать минут.
    for _ in range(5):
        attempt = login(client, "admin", "wrong-password", follow_redirects=False)
        assert attempt.status_code == 200

    blocked = login(client, "admin", "wrong-password", follow_redirects=False)
    assert blocked.status_code == 429
    assert "Слишком много попыток" in blocked.text

    # Верный пароль внутри блокировки тоже не проходит: иначе лимит ничего не даёт.
    assert login(client, "admin", "admin", follow_redirects=False).status_code == 429


def test_blocked_login_does_not_block_another_account(client):
    for _ in range(6):
        login(client, "admin", "wrong-password", follow_redirects=False)

    # Лимит по логину съеден админом; у другого логина свой счётчик, и упереться
    # он может только в лимит по адресу, который выше.
    other = login(client, "nobody", "wrong-password", follow_redirects=False)
    assert other.status_code == 200


def test_code_requests_are_capped_per_address(client, caplog):
    post_form(
        client,
        "/register",
        {"name": "Артём", "email": "student@mail.ru", "password": "secret123"},
        page="/register",
    )

    # Три запроса кода в час на адрес. Письмо при регистрации считается по
    # своему правилу (лимит регистраций с адреса), бюджет кодов оно не тратит.
    for _ in range(3):
        resent = post_form(
            client, "/verify/resend", {"email": "student@mail.ru"}, follow_redirects=False
        )
        assert resent.status_code == 302

    blocked = post_form(
        client, "/verify/resend", {"email": "student@mail.ru"}, follow_redirects=False
    )
    assert blocked.status_code == 429
    assert "Слишком много попыток" in blocked.text


def test_forgot_password_requests_are_capped(client):
    for _ in range(3):
        allowed = post_form(
            client, "/forgot-password", {"email": "student@mail.ru"}, follow_redirects=False
        )
        assert allowed.status_code == 302

    blocked = post_form(
        client, "/forgot-password", {"email": "student@mail.ru"}, follow_redirects=False
    )
    assert blocked.status_code == 429
