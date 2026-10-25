# Auth service

Аутентификация SFC. Слои: `api → services → repositories → models`.
Общие схемы (`UserCreate/UserLogin/UserSchema`, `TokenPair/TokenPayload`,
`ErrorResponse`) переиспользуются из пакета `sfc_schemas`, не дублируются здесь.

## Эндпоинты

| Метод | Путь             | Тело                | Ответ        |
|-------|------------------|---------------------|--------------|
| POST  | `/auth/register` | `UserCreate`        | `UserSchema` (201) |
| POST  | `/auth/login`    | `UserLogin`         | `TokenPair`  |
| GET   | `/auth/me`       | — (Bearer access)   | `UserSchema` |
| POST  | `/auth/refresh`  | `{refresh_token}`   | `TokenPair`  |

## Запуск

```bash
# из корня репо: окружение и инфра
cp .env.example .env && docker compose up -d

# зависимости
pip install -e shared/schemas -e "services/auth[dev]"

# миграция
cd services/auth && alembic upgrade head

# сервис
uvicorn app.main:app --reload   # docs: http://localhost:8000/docs
```

## Тесты

```bash
cd services/auth && pytest        # юнит: security + AuthService (без БД)
```

Юнит-тесты гоняют бизнес-логику через in-memory репозиторий. **Не покрыто и стоит
добавить** при наличии тестовой БД: интеграционные тесты роутов против реального
postgres (httpx + миграции) и проверка уникального индекса email на уровне БД.

## Edge cases (учтены / на заметку)

- ✅ Дубликат email → 409; неверный пароль / несуществующий юзер → 401 (одно сообщение, без user-enumeration).
- ✅ `/me` без/с битым/expired токеном → 401; refresh access-токеном (неверный `type`) → 401.
- ✅ Неактивный пользователь (`is_active=false`) → 403 на login и refresh.
- ✅ `hashed_password` не утекает в ответах (отдаём `UserSchema`).
- ⚠️ bcrypt молча обрезает пароль > 72 байт; длина ограничена 128 символами в `UserCreate`.
- ⚠️ Refresh не отзывается (stateless JWT). При необходимости logout/blacklist — хранить jti в Redis.
