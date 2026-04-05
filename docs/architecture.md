# Архитектура StudySite

## 1. High-Level схема

```mermaid
flowchart TD
    U[Browser] -->|HTTP| APP[FastAPI app\nmain.py]
    APP --> PAGES[HTML роуты\napp/api/pages/*]
    APP --> API[JSON API\napp/api/v1/*]
    PAGES --> TPL[Jinja2 templates\napp/templates/*]
    API --> SVC[Application services\napp/application/*]
    SVC --> DBR[DB repositories\napp/infrastructure/db/repositories/*]
    DBR --> DB[(SQLite data/studysite.db)]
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
2. Соответствующий модуль app/api/pages/* проверяет сессию (если нужно).
3. Для защищенных страниц пользователь перенаправляется на /login.
4. Jinja2 рендерит шаблон с данными из core-модулей.
5. Inline JS и /static/js/api.js вызывают JSON API для admin-операций.
6. Services и DB repositories читают/пишут данные в SQLite (data/studysite.db).

## 4. Роли и доступ

- user: доступ к страницам обучения (после логина).
- admin: плюс админ-панель, редактирование задач/вариантов/ссылок.

Mutation API для links/variants/users/tasks защищены server-side через require_admin.

## 5. Подсистемы

- Auth: app/core/auth.py + app/application/users/services.py + app/infrastructure/db/repositories/users_repo.py.
- Tasks: app/application/tasks/services.py + app/infrastructure/db/repositories/tasks_repo.py + app/api/v1/endpoints/tasks.py.
- Variants: app/application/variants/services.py + app/infrastructure/db/repositories/variants_repo.py + app/api/v1/endpoints/variants.py.
- Links: app/application/links/services.py + app/infrastructure/db/repositories/links_repo.py + app/api/v1/endpoints/links.py.
- Template routing: app/core/template_routing.py (маппинг номера -> шаблон).

Контентный тип в web/core нормализуется через domain value object: app/domain/tasks/value_objects.py
(единый путь для kr/dz и versioned форматов).

Seed-конфигурация variants вынесена в application слой: app/application/variants/seed_data.py
(core/variants_data.py оставлен как compatibility re-export).

## 6. Шаблонная архитектура контента

- Базовый layout: app/templates/base.html.
- Семейство ДЗ: app/templates/dz/Шаблон1..7.html.
- Семейство КР: app/templates/kr/Шаблон1..3.html.
- Шаблон 5 для ДЗ имеет базу: dz/Шаблон5_base.html и конфигурации столбцов.

## 7. Особенность состояния на фронтенде

- Для ДЗ часть состояния хранится локально в localStorage (ответы и промежуточные статусы).
- Режим редактирования admin хранится в sessionStorage (ключ currentEditPage).

Это означает, что часть поведения пользователя не синхронизируется с сервером до явного admin-действия.

## 8. Инкремент Modular Monolith (этап 1)

С 2026-04-03 в проекте добавлен новый архитектурный слой для контекста tasks без отключения legacy-кода:

- domain: app/domain/tasks/*
- application: app/application/tasks/*
- repositories: app/repositories/tasks.py
- infrastructure/json_store: app/infrastructure/json_store/tasks_repo.py
- web presenters/dependencies: app/web/presenters/tasks.py, app/web/dependencies/services.py

Текущий runtime использует стратегию совместимости:

1. dual-read: если в задаче нет canonical полей answer_kind/answer_payload, они вычисляются из legacy answer/template_type;
2. canonical-write: при создании/обновлении task сохраняются и legacy answer, и canonical answer поля.

### Обновленный поток tasks

```mermaid
flowchart LR
    R[Router endpoint/page] --> S[TaskService]
    S --> D[Answer schema normalize]
    S --> P[TaskRepository interface]
    P --> J[JsonTaskRepository]
    J --> L[core/tasks_db.py]
    L --> F[data/tasks.json]
```

Важно: core/tasks_db.py остается legacy-адаптером для миграций и утилит.
Текущий runtime использует DB backend.

## 9. DB-ready инкремент (этап 2)

С 2026-04-03 добавлен DB-фундамент для tasks:

1. SQLAlchemy ORM модель tasks + session factory.
2. Alembic scaffold и первая миграция создания таблицы tasks.
3. DB repository реализует контракт TaskRepository.

### Поток runtime

```mermaid
flowchart LR
    R[Router endpoint/page] --> S[TaskService]
    S --> P[TaskRepository interface]
    P --> D[DbTaskRepository]
    D --> O[SQLAlchemy ORM]
    O --> DB[(SQLite/PostgreSQL)]
```

Сценарий миграции данных выполняется отдельно скриптом migrate_tasks_to_db.py с dry-run поддержкой.

## 10. Imports subsystem (этап 3)

Импорт задач переведен на pipeline-подход:

1. parse: app/imports/task_import/parser.py
2. normalize: app/imports/task_import/normalizer.py
3. validate: app/imports/task_import/validator.py
4. preview: app/imports/task_import/preview.py
5. apply: app/imports/task_import/apply.py
6. report: app/imports/task_import/report.py

Оркестрация выполняется через app/application/imports/services.py.

CLI-скрипт import_tasks.py теперь является thin entrypoint и использует сервисный слой вместо прямой записи в JSON internals.

## 11. DB-ready расширение на links/variants (этап 4)

С 2026-04-03 DB-модель распространена на links и variants:

1. application services: app/application/links/services.py, app/application/variants/services.py
2. repository contracts: app/repositories/links.py, app/repositories/variants.py
3. JSON repositories: app/infrastructure/json_store/links_repo.py, app/infrastructure/json_store/variants_repo.py
4. DB repositories: app/infrastructure/db/repositories/links_repo.py, app/infrastructure/db/repositories/variants_repo.py
5. DB models: app/infrastructure/db/models/link.py, app/infrastructure/db/models/variant.py

Pages и API используют service layer для links/variants через app/web/dependencies/services.py, источником данных является БД.

## 12. DB-ready расширение на auth/users (этап 5)

С 2026-04-04 users/auth также работают через DB backend:

1. domain/application слой: app/application/users/services.py
2. repository contract: app/repositories/users.py
3. DB repository: app/infrastructure/db/repositories/users_repo.py
4. DB model: app/infrastructure/db/models/user.py

Публичный API app/core/auth.py сохранен (authenticate/get_user/create_user/delete_user/list_users). Это сохранило совместимость страниц login/admin и endpoint /api/v1/users без изменения контракта.
