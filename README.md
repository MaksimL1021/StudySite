# Курс ЕГЭ по информатике (egesosite.ru)

Площадка одного курса: ученик входит и сразу попадает внутрь курса. Подводки
здесь нет (ни лендинга, ни каталога, ни оплаты), саморегистрации тоже:
аккаунты заводит преподаватель в админке и сам сообщает ученику пароль.

Код перенесён из проекта SFC и урезан под эту задачу.

## Что внутри

```
services/
  auth/        вход, выдача токенов, заведение учеников админом
  user/        профиль (имя) и админский список пользователей с ролями
  content/     задачи номеров, работы, варианты, видео-разборы, объявления
  progress/    отметки «пройдено», «решено», избранное
frontend/landing/   Next.js 14: вход и весь интерьер курса (/learn/<курс>)
nginx/              шлюз: один origin, /api/* по сервисам, остальное во фронт
shared/schemas/     общие Pydantic-схемы (единый контракт сервисов)
```

Курс один, его идентификатор задан в `COURSE_ID` (сервис content) и в
`frontend/landing/lib/course-profile.ts`.

## Локальный запуск

```bash
cp .env.example .env          # SECRET_KEY: python3 -c "import secrets; print(secrets.token_urlsafe(48))"
docker compose -f docker-compose.local.yml up -d --build
#   http://localhost:8088   сайт (порт меняется SITE_PORT)
```

Первый админ заводится руками в базе: через API нельзя, потому что для этого уже
нужен админ.

```bash
docker compose -f docker-compose.local.yml exec postgres \
  psql -U sfc -d sfc -c "update users set role='admin' where email='you@example.com';"
```

Дальше учеников можно заводить из интерфейса: профиль курса → «Пользователи» →
«Завести ученика».

## Разработка без Docker

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e shared/schemas -e "services/auth[dev]" -e "services/user[dev]" \
            -e "services/content[dev]" -e "services/progress[dev]" ruff mypy
docker compose up -d                       # только postgres + redis + minio
cd services/auth && alembic upgrade head && uvicorn app.main:app --reload

cd frontend/landing && npm install && npm run dev
```

## Проверки перед пушем

```bash
ruff check services shared && ruff format --check services shared
for s in auth user content progress; do mypy "services/$s/app" shared/schemas/sfc_schemas; done
for s in auth user content progress; do (cd "services/$s" && pytest -q); done
cd frontend/landing && npm run typecheck && npm run lint && npm run build
```
