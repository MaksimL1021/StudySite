# API и роуты

## 1. HTML роуты

| Method | Path | Описание | Доступ |
|---|---|---|---|
| GET | / | Главная | public |
| GET | /login | Страница логина | public |
| POST | /login | Вход (почта или логин) | public |
| GET | /logout | Выход | auth |
| GET | /register | Форма регистрации | public |
| POST | /register | Создать аккаунт и отправить код | public |
| GET | /verify | Ввод кода подтверждения | public |
| POST | /verify | Подтвердить почту и войти | public |
| POST | /verify/resend | Отправить код заново | public |
| GET | /forgot-password | Запрос кода сброса | public |
| POST | /forgot-password | Отправить код сброса | public |
| GET | /reset-password | Новый пароль по коду | public |
| POST | /reset-password | Задать новый пароль | public |
| GET | /profile | Профиль | auth |
| POST | /profile/name | Сменить имя | auth |
| POST | /profile/email | Код на новый адрес | auth |
| POST | /profile/email/confirm | Подтвердить новый адрес | auth |
| GET | /numbers | Список номеров заданий | auth |
| GET | /numbers/{number} | Карточка номера (КР/ДЗ) | auth |
| GET | /numbers/{number}/{content_type} | Страница заданий по шаблону | auth |
| GET | /variants | Страница вариантов | auth |
| GET | /links | Полезные ссылки | auth |
| GET | /admin | Админ-панель | admin |

Все POST-формы входа, кодов и профиля требуют поле `csrf_token` из сессии и
считаются лимитом попыток: без токена ответ 400, при превышении лимита 429.

## 2. JSON API (prefix /api/v1)

### users

| Method | Path | Описание |
|---|---|---|
| GET | /users/ | Список пользователей (с email и email_verified) |
| POST | /users/ | Создание пользователя (логин-почта пишется и в email) |
| DELETE | /users/{username} | Удаление пользователя |

Текущая реализация users endpoints проходит через auth/service/repository слой и поддерживает backend selector (json/db) без изменения внешнего API контракта.

### tasks

| Method | Path | Описание |
|---|---|---|
| GET | /tasks/ | Список всех задач |
| POST | /tasks/ | Создание задачи (multipart) |
| PUT | /tasks/{task_id} | Обновление text/answer |
| DELETE | /tasks/{task_id} | Удаление задачи |
| POST | /tasks/reorder | Переупорядочивание задач |

Дополнение по контракту ответа (этап modular monolith):

- tasks endpoints теперь возвращают дополнительно нормализованные поля:
  - mode, mode_version
  - answer_kind, answer_payload
- legacy поля (content_type, answer, template_type и пр.) сохранены для обратной совместимости.

### variants

| Method | Path | Описание |
|---|---|---|
| POST | /variants/ | Добавить вариант |
| POST | /variants/reorder | Смена порядка |
| POST | /variants/delete | Удаление варианта |

Важно: все mutation endpoints variants требуют admin-аутентификацию.

Текущая реализация variants endpoints проходит через service/repository слой и поддерживает backend selector (json/db) без изменения внешнего API контракта.

### links

| Method | Path | Описание |
|---|---|---|
| POST | /links/ | Добавить ссылку |
| POST | /links/reorder | Смена порядка |
| POST | /links/delete | Удаление ссылки |

Важно: все mutation endpoints links требуют admin-аутентификацию.

Текущая реализация links endpoints проходит через service/repository слой и поддерживает backend selector (json/db) без изменения внешнего API контракта.

### imports

| Method | Path | Описание |
|---|---|---|
| POST | /imports/tasks | Preview/apply import pipeline для задач |

Контракт:

```json
{
  "folder": "import_data/17_kr",
  "apply": false,
  "created_by": "admin"
}
```

Ограничения:

- endpoint доступен только admin;
- folder должен находиться внутри import_data или import_data_dz;
- apply=false — preview режим, apply=true — выполняет запись.

## 3. Ключевые payload-форматы

### Создание пользователя

```json
{
  "username": "student01",
  "password": "secret",
  "role": "user"
}
```

### Reorder задач

```json
{
  "task_ids": ["uuid-1", "uuid-2", "uuid-3"]
}
```

### Reorder вариантов

```json
{
  "tab_type": "author",
  "group_idx": 0,
  "author_idx": 2,
  "old_index": 4,
  "new_index": 1
}
```

### Reorder ссылок

```json
{
  "old_index": 1,
  "new_index": 5,
  "new_order": [0, 2, 3, 1, 4, 5]
}
```

## 4. Валидация tasks/create

Основные правила:

- Нельзя одновременно отправить text и image как условие.
- Нельзя отправить задачу без text/image.
- Для шаблонов 2, 3, 6, 7 требуется attached_file.
- Для шаблона 7 требуется и attached_file, и attached_file_b.

## 5. Ошибки

Типовые статусы:

- 400 — ошибка данных/валидации.
- 403 — недостаточно прав.
- 404 — сущность не найдена.
- 409 — конфликт (например, пользователь уже существует).
- 500 — необработанное исключение в endpoint.
