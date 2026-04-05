# StudySite Docs

Эта папка содержит техническую документацию проекта StudySite, ориентированную на разработчиков и кодовых ИИ-агентов.

## Содержание

- architecture.md — общая архитектура и поток запроса.
- repository-analysis.md — глубокий анализ архитектуры, данных и рисков.
- backend.md — серверный слой: роутинг, auth, зависимости, core-модули.
- api.md — полный список API и HTML-роутов.
- data.md — структура JSON-хранилищ, форматы полей и примеры.
- frontend.md — шаблоны Jinja2, UI-режимы, JS-поведение.
- scripts.md — импорт и сервисные скрипты обслуживания данных.
- security.md — риски, техдолг и приоритеты улучшений.
- ai-agent-playbook.md — практическая инструкция для ИИ-агентов по безопасной работе в репозитории.

## Быстрый старт

1. Создать и активировать виртуальное окружение Python.
2. Установить зависимости из requirements.txt.
3. Запустить приложение через uvicorn из корня репозитория.

Пример:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Ключевая идея проекта

StudySite — это FastAPI + Jinja2 приложение для подготовки к ЕГЭ по информатике с двумя сценариями:

- КР (контрольные): показ условия и скрытых правильных ответов.
- ДЗ (домашние): ввод ответов, локальная проверка и экран итогов.

По умолчанию runtime использует SQLite БД в файле data/studysite.db (STORAGE_BACKEND=db).

Важно для командной разработки:

- `data/studysite.db` версионируется в git как канонический snapshot;
- после `git pull` у всех локально будет одинаковый файл БД;
- JSON-файлы в `data/*.json` сохранены для совместимости и миграционных сценариев.

Если после pull на локалке остались старые данные, принудительно обновите snapshot:

```bash
git restore --source=HEAD --worktree -- data/studysite.db
```

## Quality Gates

В репозитории добавлен базовый quality stack:

- Ruff (lint baseline) через pyproject.toml.
- MyPy baseline для app/domain и app/application.
- pre-commit hooks в .pre-commit-config.yaml.
- CI workflow в .github/workflows/ci.yml.

Локальная проверка перед push:

```bash
ruff check --select F .
mypy app/domain app/application --config-file pyproject.toml
pytest -q
```
