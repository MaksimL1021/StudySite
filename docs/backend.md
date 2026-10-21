# Backend: маршрутизация, auth, core

## 1. Конфигурация

Файл app/core/config.py использует pydantic-settings:

- PROJECT_NAME
- API_V1_STR (по умолчанию /api/v1)
- SECRET_KEY
- DEBUG
- DATABASE_URL (SQLAlchemy URL, по умолчанию sqlite:///data/studysite.db)
- PRODUCT_NAME, SMTP_* (почта для кодов подтверждения)
- VERIFICATION_TTL_MINUTES, RESET_TTL_MINUTES, EMAIL_CHANGE_TTL_MINUTES, CODE_MAX_ATTEMPTS
- RATE_LIMIT_ENABLED, TRUST_PROXY_HEADERS
- SESSION_COOKIE_SECURE, SESSION_MAX_AGE_DAYS

.env читается автоматически, образец лежит в .env.example.

Две переменные важны для прода:

- SECRET_KEY: с дефолтным значением приложение НЕ поднимется при DEBUG=false
  (им подписана cookie сессии, и с дефолтом её подделает кто угодно);
- TRUST_PROXY_HEADERS: включать только за nginx. Без прокси заголовок
  X-Real-IP подставляет сам клиент и обходит лимит попыток, а за прокси без
  этой переменной все посетители выглядят одним адресом, и лимит на вход
  блокирует всех сразу.

Новый принцип wiring для сервисов:

- app/web/dependencies/services.py всегда использует DB repositories;
- при старте сервиса инициализируется SQL schema через app/infrastructure/db/session.py.

## 2. Аутентификация и сессии

### Хранилище пользователей

- Таблица: users (SQLite)
- Модель: UserRecord в app/core/auth.py

### Вход

- POST /login с Form-полями username/password (принимается и почта, и логин)
  плюс csrf_token.
- Пароли хранятся bcrypt-хэшем (app/core/passwords.py). Старый sha256 ещё
  проверяется и молча заменяется на bcrypt при удачном входе: пароль есть в
  руках ровно в этот момент.
- Вход закрыт, пока почта не подтверждена (users.email_verified).
- В сессию кладется request.session["username"].

### Регистрация, коды и профиль

- Страницы: /register, /verify (+ /verify/resend), /forgot-password,
  /reset-password, /profile (имя и смена почты).
- Флоу и его правила перенесены из SFC: шестизначный код, один живой код на
  аккаунт и цель, одноразовость, бюджет в CODE_MAX_ATTEMPTS неверных попыток.
- Коды лежат в таблице auth_codes bcrypt-хэшем: файл базы версионируется в
  git, и живой код в снапшоте означал бы чужой доступ к аккаунту.
- Письма рисует app/infrastructure/email/templates.py, отправляет sender.py.
  Пустой SMTP_HOST это режим разработки: письмо печатается в лог с кодом.
- settings.registration_enabled = есть SMTP_HOST или DEBUG. При DEBUG=false без
  релея экраны регистрации, сброса пароля и смены почты отдают 404, а ссылки на
  них не рисуются (guards.require_mailer, глобал шаблонов registration_enabled).
- Смена почты в профиле: код уходит на НОВЫЙ адрес, до ввода кода остаётся
  прежняя почта. Логин аккаунта при смене НЕ меняется (на него ссылаются
  сохранённые ответы учеников), но вход по прежнему адресу закрывается.

### Защита форм

- Все POST-формы входа, кодов и профиля несут csrf_token из сессии
  (app/core/security.py, глобал шаблонов в app/api/pages/common.py).
- Лимит попыток: app/application/auth/rate_limit.py, счётчики в таблице
  auth_rate_limits. Правила те же, что в SFC: вход 10/5мин по адресу и 5/15мин
  по логину, регистрация 5/час, запрос кода 3/час на адрес.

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
