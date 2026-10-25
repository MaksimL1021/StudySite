# User service

Профиль пользователя SFC: имя и смена email с подтверждением.
Слои: `api → services → repositories → models`. Схемы берём из `sfc_schemas`.

Таблица `users` принадлежит сервису `auth` (там же её миграции). Этот сервис
работает поверх той же таблицы и мапит только колонки профиля (пароль-хеш здесь
намеренно не мапится, чтобы не мог утечь). Общий с `auth` `SECRET_KEY` позволяет
проверять access-токены без обращения к auth.

## Эндпоинты

| Метод | Путь                     | Тело / вход           | Ответ            | Auth |
|-------|--------------------------|-----------------------|------------------|------|
| GET   | `/users/me`              | — (Bearer)            | `UserSchema`     | ✅ |
| PATCH | `/users/me`              | `UserUpdate`          | `UserSchema`     | ✅ |
| POST  | `/users/me/email`        | `EmailChangeRequest`  | `MessageResponse`| ✅ |
| POST  | `/users/email/confirm`   | `VerifyTokenRequest`  | `MessageResponse`| — (авторизует токен) |

## Смена email

`POST /users/me/email` не меняет адрес сразу: он проверяет, что новый email
свободен, кладёт одноразовый токен в Redis (`token → user_id + new_email`) и через
notification-сервис шлёт письмо со ссылкой `/confirm-email?token=...` на **новый**
адрес. Адрес меняется только после `POST /users/email/confirm`.

## Запуск

```bash
pip install -e shared/schemas -e "services/user[dev]"
uvicorn app.main:app --reload --port 8001   # docs: http://localhost:8001/docs
```

## Тесты

```bash
cd services/user && pytest   # UserService на in-memory коллабораторах (без БД/Redis)
```
