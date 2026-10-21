git # AGENTS.md

Инструкция для кодовых ИИ-агентов, работающих с репозиторием StudySite.

## Project Overview

StudySite — учебное веб-приложение для подготовки к ЕГЭ (информатика):

- FastAPI backend
- Jinja2 templates frontend
- SQLite storage в data/studysite.db (JSON в data/ остался для миграций)
- Контентные режимы: КР и ДЗ
- Админские операции: CRUD пользователей, задач, вариантов, ссылок
- Саморегистрация по почте с подтверждением шестизначным кодом

## Repository Map

- main.py — входная точка FastAPI.
- app/api/pages.py — HTML-страницы.
- app/api/v1/endpoints/ — JSON API.
- app/core/ — auth, data-access, template routing.
- app/templates/ — Jinja2 шаблоны.
- app/static/ — css/js/uploads.
- data/ — users/tasks/variants/links.
- docs/ — подробная техдокументация.

## Setup Commands

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Development Workflow

1. Сначала прочитать docs/README.md и профильный раздел docs/*.md.
2. Для backend-изменений проверять связку endpoint -> core -> data schema.
3. Для frontend-изменений проверять base.html и конкретный шаблон dz/kr.
4. Для полей задач обновлять и backend, и inline editor, и импортный скрипт (если нужно).

## Testing Instructions

Автотесты: `pytest -q` (unit + integration, включая флоу регистрации, сброса
пароля, профиля и защиты форм).

Минимальная обязательная ручная проверка:

0. /register: регистрация, код из письма (без SMTP он печатается в лог),
   автологин после ввода кода.
1. /login: успешный вход и выход.
2. /numbers: переходы по номерам.
3. /numbers/{number}/dz и /numbers/{number}/kr: корректный рендер задач.
4. /variants и /links: загрузка и (для admin) add/delete/reorder.
5. /admin: создание и удаление пользователя.

## Code Style and Guardrails

- Предпочитать минимальные изменения без лишнего рефакторинга.
- Не менять JSON-структуры data/* без документированного плана.
- Не удалять массово файлы из app/static/uploads.
- Новые mutation API защищать server-side проверкой прав (require_admin).
- Сохранять совместимость template_routing.py с существующими шаблонами.

## Security Notes

- SECRET_KEY должен приходить из .env: с дефолтом приложение не поднимется при
  DEBUG=false.
- Пароли на bcrypt (app/core/passwords.py); старый sha256 проверяется и
  заменяется при входе, эту ветку не выбрасывать, пока в базе есть такие хэши.
- Новые POST-формы защищать csrf_token (см. app/api/pages/guards.py) и, если
  форма шлёт письмо или проверяет секрет, лимитом попыток.
- Одноразовые коды только через CodeService: он держит TTL, одноразовость и
  бюджет попыток. Сам код в базу не писать, там bcrypt-хэш.
- Проверять upload-валидацию (тип/размер файла) при изменениях endpoints/tasks.py.

## PR / Change Notes

В описании изменения указывать:

1. Какие файлы в app/core, app/api, app/templates затронуты.
2. Требуются ли миграции data/*.json.
3. Какие ручные сценарии были проверены.
4. Какие docs/*.md обновлены.

## Documentation for Agents

Подробные материалы находятся в docs/:

- docs/architecture.md
- docs/backend.md
- docs/api.md
- docs/data.md
- docs/frontend.md
- docs/scripts.md
- docs/security.md
- docs/ai-agent-playbook.md
