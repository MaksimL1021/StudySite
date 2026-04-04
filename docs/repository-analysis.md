# Глубокий анализ репозитория StudySite

## 0. Актуализация (2026-04-04)

Документ ниже содержит исторический анализ до полной второй волны cleanup.
Текущее состояние системы:

1. Runtime по умолчанию DB-first (STORAGE_BACKEND=db), SQLite файл data/studysite.db.
2. HTML-роуты модульные: app/api/pages/* (home_auth, numbers, resources, admin).
3. Mutation API links/variants/users/tasks закрыты server-side через require_admin.
4. Каноническая нормализация content_type централизована в app/domain/tasks/value_objects.py.
5. Включены базовые quality gates: ruff + mypy + pre-commit + CI workflow.

Разделы ниже полезны как ретроспектива, но приоритет у фактического состояния кода и docs/backend.md + docs/architecture.md.

## 1. Назначение репозитория

Репозиторий реализует сайт подготовки к заданиям ЕГЭ по информатике с акцентом на:

- структурированный доступ к номерам заданий;
- варианты (реальные, от Яндекса, авторские);
- практику в формате КР и ДЗ;
- админское редактирование контента без отдельной CMS.

## 2. Фактическая архитектурная модель

Архитектура монолитная, но разделена по слоям:

1. Web layer: FastAPI + Jinja2.
2. Application layer: pages.py + API endpoints.
3. Data access layer: core/*_db.py.
4. Storage layer: JSON + filesystem uploads.

Плюсы:

- низкий порог входа;
- быстрая правка контента;
- прозрачные данные без СУБД.

Минусы:

- нет транзакционности;
- ограниченная масштабируемость;
- сложнее обеспечить целостность при конкурентной записи.

## 3. Анализ предметной модели

### users

- простая RBAC модель (admin/user);
- admin может создавать и удалять пользователей.

### tasks

- центральная сущность контента;
- поддержка разных шаблонов ответа;
- привязка к number + content_type + problem_number.

### variants

- иерархическая модель real/yandex/author;
- author содержит дополнительный уровень authors.

### links

- плоская коллекция с категорией.

## 4. Потоки данных

### Поток загрузки контента

admin UI или import_tasks.py -> endpoints/tasks.py -> tasks_db.py -> data/tasks.json + uploads.

### Поток отображения задач

/pages -> template_routing -> дз/кр шаблон -> tasks_db.get_tasks_by_number -> рендер карточек.

### Поток редактирования порядка

drag&drop на клиенте -> /api/v1/*/reorder -> *_db.py -> запись нового порядка в JSON.

## 5. Инженерные наблюдения

1. Проект имеет сильную ориентацию на runtime-шаблоны и интерактив в inline JS.
2. В шаблонах заметно дублирование структурных блоков, особенно между dz/Шаблон1..7.
3. Ответы в tasks.json хранятся в смешанном формате (plain + JSON-string), что повышает сложность последующей эволюции.
4. Механизм шаблонной маршрутизации устойчив, но сильно завязан на ручные словари map.

## 6. Масштабируемость и эксплуатация

Текущий подход подходит для single-instance и умеренного объема данных.

Пределы:

- рост uploads без очистки;
- возможные конфликты записи JSON;
- ручное тестирование без CI-проверок функционала.

## 7. Основные точки риска

1. Безопасность auth (sha256, дефолтный SECRET_KEY).
2. Неоднородная защита admin API.
3. Отсутствие контрактных автотестов.
4. Отсутствие миграций формата данных.

## 8. Приоритетный roadmap (рекомендация)

### Этап 1 (минимальная стабилизация)

- закрыть admin mutation endpoint-ы require_admin;
- вынести секреты в .env и отключить DEBUG в production;
- добавить валидацию upload и ограничения размера.

### Этап 2 (качество кода)

- вынести повторяющуюся JS-логику в отдельные static/js модули;
- сократить дублирование dz/kr шаблонов через макросы/partials;
- унифицировать формат answer (схема по template_type).

### Этап 3 (подготовка к росту)

- добавить lightweight DB (например SQLite/PostgreSQL) или слой блокировок для JSON;
- ввести smoke/e2e автотесты ключевых пользовательских сценариев;
- подготовить миграции данных.

## 9. Вывод

StudySite уже функционально богат и пригоден для учебного production-like использования в небольшой команде/классе.
Главный технический вызов сейчас — управляемость роста: безопасность, единообразие данных и снижение дублирования в шаблонах.

## 10. Progress delta (2026-04-03)

Реализован первый архитектурный инкремент для bounded context tasks:

1. Добавлены новые слои domain/application/repositories/infrastructure/web для tasks.
2. Роуты tasks и page rendering задач переведены на service layer.
3. Введен canonical answer schema с dual-read/canonical-write стратегией.
4. Расширена storage-модель TaskRecord нормализованными полями (mode/mode_version/answer_kind/answer_payload).
5. Усилен контроль доступа: mutation endpoints variants/links теперь требуют admin.

Что еще не завершено:

1. Расширение imports pipeline на API-preview endpoint и unified reports UI.
2. Расширение DB backend (SQLAlchemy/Alembic) на users/variants/links и полные parity-тесты.
3. Presentation cleanup (массовый вынос inline JS, унификация dz/kr).

Дополнение по этапу DB-ready:

1. Введен STORAGE_BACKEND selector (json/db) и DATABASE_URL.
2. Реализован DbTaskRepository с контрактом TaskRepository.
3. Добавлены Alembic scaffold и initial migration для tasks table.
4. Добавлен migration script migrate_tasks_to_db.py (dry-run + apply).
5. Импорт задач переведен на modular pipeline и подключен к TaskService boundary.
