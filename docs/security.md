# Security и техдолг

## 1. Критичные риски

1. Секрет по умолчанию в config.py (SECRET_KEY) небезопасен для production.
2. Пароли хэшируются sha256 без соли и без password-hardening.
3. Нет rate limiting для логина.

## 2. Средние риски

1. Нет ограничений на размер/тип загружаемых файлов.
2. DEBUG=True по умолчанию.
3. Отсутствует централизованный rate limiting / brute-force защита для /login.

## 3. Операционные риски

1. JSON storage подвержен перезаписи при конкурентных изменениях.
2. Отсутствуют миграции схемы и контроль версий данных.
3. Большая папка uploads может быстро расти без lifecycle policy.

## 4. Рекомендуемый порядок улучшений

1. Вынести SECRET_KEY в .env и сделать обязательным для старта.
2. Перейти с sha256 на bcrypt/argon2.
3. Ввести валидацию upload по MIME/extension/size.
4. Переключить DEBUG=False для production конфигурации.
5. Добавить rate limiting для login/auth mutation endpoints.
6. Добавить smoke-тесты ключевых роутов и auth-flow.

Примечание по статусу:

- mutation endpoints links/variants/users/tasks уже закрыты require_admin.

## 5. Техдолг по архитектуре

- Перенасыщенные шаблоны inline JS.
- Дублирование логики между dz/kr шаблонами.
- Сильная связка шаблонов и структуры answer.
- Отсутствие слоя сервисов между API и JSON-хранилищами.

## 6. Минимальный чеклист перед деплоем

1. Проверить .env и SECRET_KEY.
2. Проверить права доступа на app/static/uploads и data/.
3. Создать резервную копию data/.
4. Прогнать ручные сценарии: login, numbers, variants, links, admin CRUD.
5. Проверить размер uploads и доступность CDN SortableJS.
