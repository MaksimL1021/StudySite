# Данные и схемы JSON

## 1. Общее

Runtime работает в DB-only режиме и использует SQLite:

- `data/studysite.db` — основной storage приложения (канонический snapshot в git).

JSON-файлы в папке `data/` сохранены для обратной совместимости и миграций:

- users.json
- tasks.json
- links.json
- variants.json

## 2. users.json

Ключ верхнего уровня: username.

Пример:

```json
{
  "admin": {
    "username": "admin",
    "password_hash": "<sha256>",
    "role": "admin",
    "created_by": "",
    "created_at": "2026-04-03 14:55:34"
  }
}
```

Поля:

- username: string
- password_hash: string
- role: admin | user
- created_by: string
- created_at: string datetime

## 3. tasks.json

Ключ верхнего уровня: task_id (UUID).

Пример записи:

```json
{
  "2ebc4b35-9f4b-467c-94b7-3780da5fbbb1": {
    "id": "2ebc4b35-9f4b-467c-94b7-3780da5fbbb1",
    "content_type": "kr",
    "template_type": "1",
    "number": "1",
    "problem_number": "1",
    "text": "",
    "answer": "57",
    "image_filename": "b6b8..._original_image.png_",
    "file_filename": null,
    "file_b_filename": null,
    "created_at": "2026-04-02 08:04:52",
    "created_by": "auto_import"
  }
}
```

Поля:

- id: UUID string
- content_type: kr | dz | kr2 | dz2 | ...
- template_type: 1 | 2 | 3 | 4 | 5.1 | 5.2 | 5.3 | 5.4 | 6 | 7
- number: номер задания (строка)
- problem_number: порядковый номер задачи внутри группы
- text: текст условия (если без изображения)
- answer: строка или JSON-строка (зависит от шаблона)
- image_filename: имя изображения в uploads или null
- file_filename: имя Файла А или null
- file_b_filename: имя Файла Б или null
- created_at: timestamp
- created_by: username/источник импорта

Новые поля (эволюционный этап modular monolith, совместимы с legacy):

- mode: kr | dz
- mode_version: integer, версия режима (1, 2, ...)
- collection_id: строковый ключ коллекции (например, 17:dz:1)
- order_index: целое значение порядка внутри коллекции
- prompt_type: text | image | mixed
- prompt_text: нормализованный текст условия
- answer_kind: single | pair | pairs | matrix | blocks_ab
- answer_payload: canonical JSON-структура ответа
- updated_at: timestamp последнего изменения

## 4. Форматы поля answer

- template 1, 2: plain string
- template 3, 6: JSON-массив из двух значений
- template 4: JSON-массив из трех пар (для 19-21)
- template 5.x: JSON-массив из 10 строк, каждая строка массив колонок
- template 7: JSON-массив из двух блоков (A/B)

## 4.1 Canonical answer schema (новый слой)

В runtime действует dual-read + canonical-write:

1. legacy `answer` продолжает храниться для совместимости шаблонов;
2. при create/update дополнительно сохраняются `answer_kind` и `answer_payload`;
3. при чтении старых записей canonical-структура вычисляется из legacy answer/template_type.

Примеры canonical payload:

```json
{"kind": "single", "value": "57"}
```

```json
{"kind": "pair", "values": ["11", "100"]}
```

```json
{"kind": "pairs", "values": [["x", "y"], ["a", "b"], ["m", "n"]]}
```

```json
{"kind": "matrix", "values": [["1", "2"], ["3", "4"]]}
```

```json
{"kind": "blocks_ab", "block_a": ["A", "B"], "block_b": ["C", "D"]}
```

## 5. links.json

Текущий репозиторий может содержать пустой список.

Пример:

```json
[
  {
    "title": "Решу ЕГЭ",
    "url": "https://inf-ege.sdamgia.ru/",
    "type": "link",
    "category": "Ссылки для подготовки к ЕГЭ"
  }
]
```

## 6. variants.json

Корневые разделы:

- real
- yandex
- author

author имеет уровень authors внутри year-блока.

## 7. Важные ограничения

1. Нет транзакций: любые конкурентные записи могут перетирать данные.
2. Нет валидации схемы на уровне файла.
3. Порядок задач/ссылок/вариантов зависит от ручной логики reorder.
4. Миграции форматов выполняются скриптами, не framework-ом.

## 8. DB таблицы (этап 4)

В runtime используются таблицы:

- links:
  - id, title, url, link_type, category, order_index
- variants:
  - id, tab_type, group_idx, author_idx, order_index, title, url

Для variants сохраняется совместимый UI-формат чтения (real/yandex/author), но в БД данные лежат в плоском виде по scope-группам.

- users:
  - username, password_hash, name, role, created_by, created_at, email,
    email_verified
  - username это логин; у саморегистрированных аккаунтов он равен почте, с
    которой аккаунт заведён, и при смене почты НЕ меняется (на него ссылаются
    user_page_states)
  - email лежит как NULL, когда адреса нет: под UNIQUE пустые строки друг с
    другом не уживаются
  - email_verified = false закрывает вход; аккаунты, созданные админом, сразу
    подтверждены (подтверждать их почту нечем)
- auth_codes:
  - username, purpose (register | reset | email_change), code_hash, payload,
    expires_at, attempts, created_at
  - ключ составной (аккаунт + цель), поэтому код одной цели не подменяет
    другую, а повторная отправка перезаписывает строку
  - сам код не хранится, только bcrypt-хэш
- auth_rate_limits:
  - key, count, expires_at (фиксированное окно попыток)
