# Backend: маршрутизация, auth, core

## 1. Конфигурация

Файл app/core/config.py использует pydantic-settings:

- PROJECT_NAME
- API_V1_STR (по умолчанию /api/v1)
- SECRET_KEY
- DEBUG
- DATABASE_URL (SQLAlchemy URL, по умолчанию sqlite:///data/studysite.db)

.env читается автоматически.

Новый принцип wiring для сервисов:

- app/web/dependencies/services.py всегда использует DB repositories;
- при старте сервиса инициализируется SQL schema через app/infrastructure/db/session.py.

## 2. Аутентификация и сессии

### Хранилище пользователей

- Таблица: users (SQLite)
- Модель: UserRecord в app/core/auth.py

### Вход

- POST /login с Form-полями username/password.
- Сравнение sha256(password) с записью пользователя в БД.
- В сессию кладется request.session["username"].

### Зависимости FastAPI

- get_current_user(request)
- require_auth(request)
- require_admin(request)

require_admin проверяет role == "admin".

## 3. HTML-слой (app/api/pages/*)

Основные функции:

- home/login/logout
- numbers/number_detail/content_type
- variants/links
- admin

Структура HTML-роутов теперь модульная:

- app/api/pages/home_auth.py
- app/api/pages/numbers.py
- app/api/pages/resources.py
- app/api/pages/admin.py
- app/api/pages/__init__.py (агрегация роутеров)

Точка выбора шаблона контента:

- app/core/template_routing.py -> get_template_for_number(number, content_type)

Контентный тип (kr/dz + версии: kr2, kr_v2, dz-3 и т.д.) нормализуется через domain helper
app/domain/tasks/value_objects.py (normalize_content_type, build_content_label).

Важно: /admin больше не тянет задачи отдельным legacy-путем. Страница отвечает за управление пользователями,
а задачи управляются через профильные маршруты numbers/tasks.

## 4. Core-хранилища

### tasks_db.py

- create_task
- delete_task
- list_tasks
- get_tasks_by_number
- reorder_tasks
- update_task

Особенность: problem_number авто-сдвигается внутри группы (content_type + number).

### variants_db.py

- get_variants
- add_variant
- reorder_variants
- delete_variant

Данные хранятся древовидно: real/yandex/author.
Seed-структура вариантов находится в app/application/variants/seed_data.py.

### links_db.py

- get_links
- add_link
- delete_link
- reorder_links

Поддерживается reorder с new_order (перестановка по индексам).

## 5. Upload контур

Маршрут создания задач поддерживает multipart загрузку:

- image
- attached_file
- attached_file_b

Файлы сохраняются в app/static/uploads/ с UUID-префиксом.

## 6. Что важно для ИИ-агента при правках backend

1. Не менять поля TaskRecord/UserRecord без миграционного плана.
2. При изменении схемы БД добавлять Alembic migration.
3. Сохранять совместимость с текущими шаблонами ДЗ/КР.
4. Любые новые protected API закрывать require_admin.
5. При правке auth учитывать bootstrap admin пользователя в users service.

## 7. DB слой

Ключевые DB-компоненты для tasks:

- ORM модель: app/infrastructure/db/models/task.py
- Session/engine: app/infrastructure/db/session.py
- DB repository: app/infrastructure/db/repositories/tasks_repo.py
- Alembic scaffold: alembic.ini, alembic/env.py, alembic/versions/20260403_0001_create_tasks_table.py

Runtime использует только DB backend.

## 8. DB слой для links/variants

Добавлены компоненты DB backend для links и variants:

- ORM модели:
	- app/infrastructure/db/models/link.py
	- app/infrastructure/db/models/variant.py
- DB repositories:
	- app/infrastructure/db/repositories/links_repo.py
	- app/infrastructure/db/repositories/variants_repo.py
- Service wiring:
	- app/web/dependencies/services.py (get_link_service, get_variant_service)
- Alembic migration:
	- alembic/versions/20260403_0002_create_links_variants_tables.py

Важно: runtime-поведение страниц /links и /variants, а также API endpoints links/variants сохраняет старый контракт, источником данных является БД.

## 9. DB слой для users/auth

Добавлены компоненты DB backend для users/auth:

- ORM модель:
	- app/infrastructure/db/models/user.py
- DB repository:
	- app/infrastructure/db/repositories/users_repo.py
- Application service:
	- app/application/users/services.py
- Auth facade (совместимость API):
	- app/core/auth.py
- Alembic migration:
	- alembic/versions/20260404_0003_create_users_table.py

Важно: внешнее поведение login/logout и /api/v1/users сохраняется, включая auto-bootstrap admin пользователя.

## 10. JSON-данные

JSON-файлы в data/*.json сохранены как legacy snapshot для миграций и утилит,
но не используются runtime-контуром веб-приложения.
