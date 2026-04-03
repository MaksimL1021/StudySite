# Backend: маршрутизация, auth, core

## 1. Конфигурация

Файл app/core/config.py использует pydantic-settings:

- PROJECT_NAME
- API_V1_STR (по умолчанию /api/v1)
- SECRET_KEY
- DEBUG

.env читается автоматически.

## 2. Аутентификация и сессии

### Хранилище пользователей

- Файл: data/users.json
- Модель: UserRecord в app/core/auth.py

### Вход

- POST /login с Form-полями username/password.
- Сравнение sha256(password) с users.json.
- В сессию кладется request.session["username"].

### Зависимости FastAPI

- get_current_user(request)
- require_auth(request)
- require_admin(request)

require_admin проверяет role == "admin".

## 3. HTML-слой (pages.py)

Основные функции:

- home/login/logout
- numbers/number_detail/content_type
- variants/links
- admin

Точка выбора шаблона контента:

- app/core/template_routing.py -> get_template_for_number(number, content_type)

Контентный тип может быть с суффиксами (kr2, dz2 и т.д.), но маршрутизация в базовый тип идет по split('_')[0] в pages.py.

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

1. Не ломать формат JSON в data/*.json.
2. Не менять поля TaskRecord/UserRecord без миграционного плана.
3. Сохранять совместимость с текущими шаблонами ДЗ/КР.
4. Любые новые protected API закрывать require_admin.
5. При правке auth учитывать существующих пользователей в users.json.
