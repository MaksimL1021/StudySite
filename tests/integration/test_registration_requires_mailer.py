"""Без настроенного релея регистрация на проде закрыта.

Весь флоу держится на письме с кодом. Если релея нет, код печатается в лог: в
разработке это рабочий режим, а на проде ученик зарегистрировался бы и остался
с заблокированным аккаунтом, потому что кода он не увидит никогда.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main
from app.core.auth import _user_service_singleton
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies
from tests.helpers import login


@pytest.fixture
def prod_without_mailer(tmp_path: Path):
    """Прод-режим: DEBUG выключен, SMTP не настроен."""
    original = (settings.DATABASE_URL, settings.DEBUG, settings.SMTP_HOST)
    settings.DATABASE_URL = f"sqlite:///{tmp_path / 'no_mailer.db'}"
    settings.DEBUG = False
    settings.SMTP_HOST = ""

    reset_db_engine_cache()
    _user_service_singleton.cache_clear()
    service_dependencies._registration_service_singleton.cache_clear()
    service_dependencies._profile_service_singleton.cache_clear()
    try:
        with TestClient(main.app) as client:
            yield client
    finally:
        settings.DATABASE_URL, settings.DEBUG, settings.SMTP_HOST = original
        reset_db_engine_cache()
        _user_service_singleton.cache_clear()
        service_dependencies._registration_service_singleton.cache_clear()
        service_dependencies._profile_service_singleton.cache_clear()


@pytest.mark.parametrize("path", ["/register", "/verify", "/forgot-password", "/reset-password"])
def test_pages_are_closed(prod_without_mailer, path):
    assert prod_without_mailer.get(path).status_code == 404


def test_posting_to_a_closed_page_creates_nothing(prod_without_mailer):
    response = prod_without_mailer.post(
        "/register",
        data={"name": "Артём", "email": "student@mail.ru", "password": "secret123"},
    )

    assert response.status_code == 404
    # Аккаунта нет, значит и входить нечем.
    assert login(prod_without_mailer, "student@mail.ru", "secret123").status_code == 200


def test_login_page_hides_the_links(prod_without_mailer):
    page = prod_without_mailer.get("/login").text

    assert "Зарегистрироваться" not in page
    assert "Забыли пароль" not in page


def test_profile_hides_email_change(prod_without_mailer):
    login(prod_without_mailer, "admin", "admin")

    profile = prod_without_mailer.get("/profile")

    assert profile.status_code == 200
    assert "Отправить код" not in profile.text
    # Имя править по-прежнему можно: письма оно не требует.
    assert "Как вас зовут" in profile.text


def test_everything_works_once_a_relay_is_configured(prod_without_mailer):
    settings.SMTP_HOST = "smtp.example.ru"
    try:
        assert prod_without_mailer.get("/register").status_code == 200
        assert "Зарегистрироваться" in prod_without_mailer.get("/login").text
    finally:
        settings.SMTP_HOST = ""
