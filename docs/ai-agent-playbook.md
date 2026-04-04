# Playbook для ИИ-агентов

## 1. Цель

Этот документ задает практику безопасной работы кодовых агентов в репозитории StudySite.

## 2. Контекст проекта

- Backend: FastAPI
- Frontend: Jinja2 + inline JS
- Data layer: DB-first (SQLite by default) + JSON compatibility layer
- Основные предметные сущности: users, tasks, variants, links

## 3. Где начинать анализ

1. main.py
2. app/api/pages/__init__.py и app/api/pages/*
3. app/api/v1/endpoints/*
4. app/application/*, app/domain/*, app/infrastructure/*
5. app/templates/base.html + нужный шаблон dz/kr
6. data/studysite.db (и data/*.json для legacy/миграций)

## 4. Правила безопасных правок

1. Не менять формат data/*.json без плана миграции.
2. Не удалять файлы в app/static/uploads массово.
3. Не вносить несовместимые изменения в template_routing.py без обновления шаблонов.
4. Для новых mutation API обязательно добавлять проверку прав.
5. Для новых полей задач обновлять одновременно:
   - dataclass TaskRecord
   - create/update endpoint
   - шаблоны и inline editor
   - импортный скрипт (если поле влияет на импорт)

## 5. Проверки после изменений

Минимум:

1. Открыть /login и войти.
2. Открыть /numbers, /variants, /links.
3. Для admin: создать и удалить тестового пользователя.
4. Для admin: добавить/удалить тестовую ссылку или вариант.
5. Для задач: убедиться, что карточки корректно рендерятся и сортируются.

## 6. Частые ловушки

1. content_type содержит суффиксы (kr2, dz2), а не только kr/dz.
2. answer в tasks.json может быть JSON-строкой, а не plain text.
3. Некоторые шаблоны завязаны на структуру data-answer для JS-проверки.
4. Редактирование включается через sessionStorage и может маскировать баги в обычном режиме.

## 7. Что делать при крупных изменениях

1. Вести изменения малыми шагами.
2. После каждого шага валидировать runtime.
3. Отдельно документировать новые поля и endpoint-ы в docs/api.md и docs/data.md.
4. Обновлять AGENTS.md при изменении процесса разработки.
