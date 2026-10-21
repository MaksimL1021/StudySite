"""Помощники тестов: формы входа, кодов и профиля защищены токеном сессии.

Токен лежит скрытым полем на самой странице, поэтому тест, как и браузер,
сначала открывает страницу с формой, а потом отправляет форму. Страницу можно
не указывать: подойдёт любая, где форма есть, потому что токен один на сессию.
"""

import re

from fastapi.testclient import TestClient

_FIELD = re.compile(r'name="csrf_token" value="([^"]+)"')


def csrf_for(client: TestClient, path: str = "") -> str:
    """Токен формы. Без `path` берётся экран входа, а для вошедшего - профиль."""
    pages = [path] if path else ["/login", "/profile"]
    for page in pages:
        response = client.get(page)
        match = _FIELD.search(response.text)
        if match is not None:
            return match.group(1)
    raise AssertionError(f"не нашёл поле csrf_token на страницах {pages}")


def post_form(client: TestClient, path: str, data: dict, page: str = "", **kwargs):
    """Отправить форму, подложив токен со страницы с формой."""
    payload = dict(data)
    payload.setdefault("csrf_token", csrf_for(client, page))
    return client.post(path, data=payload, **kwargs)


def login(client: TestClient, username: str, password: str, **kwargs):
    """Войти через форму входа.

    Страницу для токена не задаём: тест может входить другим аккаунтом, не
    выходя из прежнего, а вошедшему /login отдаёт редирект, и формы там нет.
    """
    return post_form(client, "/login", {"username": username, "password": password}, **kwargs)
