# Операционные скрипты

## 1. Назначение

Скрипты в корне репозитория используются для импорта данных и одноразовых исправлений структуры файлов/ответов.

## 2. import_tasks.py

Главный импортный скрипт.

Теперь это entrypoint для import pipeline:

1. parse (TaskImportParser)
2. normalize (TaskImportNormalizer)
3. validate (TaskImportValidator)
4. preview (TaskImportPreviewBuilder)
5. apply (TaskImportApplier -> TaskService)
6. report (text/json)

Ключевое изменение: скрипт больше не пишет напрямую в storage internals, а использует service/repository boundary.

Примеры:

```bash
python import_tasks.py ./17_dz --format text
python import_tasks.py ./17_dz --apply --created-by admin
python import_tasks.py ./17_dz --apply --format json
```

## 3. fix_excel_cols.py

Утилита для нормализации названий колонок в Excel.

Пример:

- Картинки -> Картинка
- Ответы -> Ответ

## 4. fix_17.py

Диагностический скрипт проверки формата answer для template_type == 3.

## 5. rename_old_files.py и fix_old_names.py

Скрипты переименования вложений в uploads и синхронизации ссылок в tasks.json.

Цель:

- привести файлы к формату <uuid>_original_<имя>;
- избежать старых/несогласованных имен.

## 6. Рекомендации по безопасному запуску

1. Всегда делать backup data/tasks.json и app/static/uploads перед массовыми операциями.
2. Запускать скрипты из корня репозитория StudySite.
3. После скрипта проверять JSON на валидность и выборочно открывать карточки задач в UI.
4. Фиксировать batch-операции в отдельном коммите.

## 7. Чего нет

- Нет formal миграционного pipeline.
- Нет dry-run режима для всех старых fix-скриптов (для import_tasks.py dry-run уже реализован через preview default mode).
- Нет rollback-автоматики.

## 8. Новый базовый слой для нормализации answer

С 2026-04-03 в проекте есть единый доменный адаптер ответа:

- app/domain/tasks/answer_schema.py

Он уже используется сервисным слоем tasks и может применяться импортным pipeline на этапах normalize/validate.
Это подготовительный шаг перед полной декомпозицией import_tasks.py в parse -> normalize -> validate -> preview -> apply.

## 9. JSON -> DB миграция (tasks)

Добавлен скрипт:

- migrate_tasks_to_db.py

Назначение:

1. Инициализирует DB schema для tasks.
2. Копирует/обновляет задачи из JSON storage в SQL таблицу tasks.
3. Поддерживает dry-run режим.

Примеры:

```bash
python migrate_tasks_to_db.py --dry-run
python migrate_tasks_to_db.py
python migrate_tasks_to_db.py --database-url sqlite:///data/studysite.db
```

## 10. Alembic

В репозитории есть базовый Alembic scaffold:

- alembic.ini
- alembic/env.py
- alembic/versions/20260403_0001_create_tasks_table.py

Пример команд:

```bash
alembic upgrade head
alembic revision -m "next change"
```

## 11. JSON -> DB миграция (users)

Добавлен скрипт:

- migrate_users_to_db.py

Назначение:

1. Инициализирует DB schema для users.
2. Копирует/обновляет пользователей из JSON storage в SQL таблицу users.
3. Поддерживает dry-run режим.

Примеры:

```bash
python migrate_users_to_db.py --dry-run
python migrate_users_to_db.py
python migrate_users_to_db.py --database-url sqlite:///data/studysite.db
```
