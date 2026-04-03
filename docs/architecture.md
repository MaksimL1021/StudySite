# Архитектура StudySite

## 1. High-Level схема

```mermaid
flowchart TD
    U[Browser] -->|HTTP| APP[FastAPI app\nmain.py]
    APP --> PAGES[HTML роуты\napp/api/pages.py]
    APP --> API[JSON API\napp/api/v1/*]
    PAGES --> TPL[Jinja2 templates\napp/templates/*]
    API --> CORE[core/*_db.py и auth.py]
    CORE --> DATA[data/*.json]
    PAGES --> STATIC[/static/*]
    STATIC --> UPLOADS[app/static/uploads/*]
```

## 2. Точка входа

Файл main.py:

- создает экземпляр FastAPI;
- подключает SessionMiddleware;
- монтирует статику по /static;
- подключает pages_router (HTML) и api_v1_router (/api/v1).

## 3. Runtime pipeline

1. Пользователь открывает страницу.
2. pages.py проверяет сессию (если нужно).
3. Для защищенных страниц пользователь перенаправляется на /login.
4. Jinja2 рендерит шаблон с данными из core-модулей.
5. Inline JS и /static/js/api.js вызывают JSON API для admin-операций.
6. core-модули читают/пишут JSON в data/*.json.

## 4. Роли и доступ

- user: доступ к страницам обучения (после логина).
- admin: плюс админ-панель, редактирование задач/вариантов/ссылок.

Особенность: часть API (links/variants) не содержит явной server-side зависимости require_admin. На практике доступ ограничивается UI, но это риск (см. security.md).

## 5. Подсистемы

- Auth: app/core/auth.py (users.json, sha256 пароли, роли).
- Tasks: app/core/tasks_db.py + app/api/v1/endpoints/tasks.py.
- Variants: app/core/variants_db.py + app/api/v1/endpoints/variants.py.
- Links: app/core/links_db.py + app/api/v1/endpoints/links.py.
- Template routing: app/core/template_routing.py (маппинг номера -> шаблон).

## 6. Шаблонная архитектура контента

- Базовый layout: app/templates/base.html.
- Семейство ДЗ: app/templates/dz/Шаблон1..7.html.
- Семейство КР: app/templates/kr/Шаблон1..3.html.
- Шаблон 5 для ДЗ имеет базу: dz/Шаблон5_base.html и конфигурации столбцов.

## 7. Особенность состояния на фронтенде

- Для ДЗ часть состояния хранится локально в localStorage (ответы и промежуточные статусы).
- Режим редактирования admin хранится в sessionStorage (ключ currentEditPage).

Это означает, что часть поведения пользователя не синхронизируется с сервером до явного admin-действия.
