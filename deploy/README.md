# Выкладка StudySite на VPS

Сервер: `2.27.54.62` (egesosite.ru), nginx + https, приложение FastAPI за ним.
Деплой ручной.

## 0. Главный риск: база данных лежит в git

`data/studysite.db` ВЕРСИОНИРУЕТСЯ в репозитории как канонический снапшот для
разработки. На проде в этом же файле лежат живые аккаунты учеников и их
сохранённые ответы (`user_page_states`). Значит `git pull`, `git checkout` и
`git reset --hard` в рабочей копии на сервере способны затереть боевую базу
снапшотом из репозитория, а `git stash` потом «вернёт» её поверх новой схемы.

Поэтому перед первой же выкладкой боевую базу надо вынести ИЗ репозитория:

```bash
install -d -o <пользователь-приложения> -g <группа> /var/lib/studysite
cp /путь/к/репо/data/studysite.db /var/lib/studysite/studysite.db
# и в .env приложения:
DATABASE_URL=sqlite:////var/lib/studysite/studysite.db   # четыре слеша: путь абсолютный
```

После этого рабочая копия становится обычным кодом: её можно обновлять git'ом
без оглядки на данные. Файл `data/studysite.db` из репозитория на проде просто
не используется.

## 1. Что нужно в .env на проде

```bash
SECRET_KEY=<python3 -c "import secrets; print(secrets.token_urlsafe(48))">
DEBUG=false
DATABASE_URL=sqlite:////var/lib/studysite/studysite.db

# Почта для кодов подтверждения. Без этих настроек код не уйдёт человеку,
# а напечатается в лог сервера.
SMTP_HOST=<релей>
SMTP_PORT=587
SMTP_USERNAME=<учётка>
SMTP_PASSWORD=<пароль приложения>
SMTP_START_TLS=true
SMTP_USE_TLS=false
SMTP_FROM=<адрес, совпадающий с учёткой релея>
PRODUCT_NAME=StudySite

# Сайт на https и стоит за nginx, поэтому обе переменные обязательны:
SESSION_COOKIE_SECURE=true
TRUST_PROXY_HEADERS=true
```

`DEBUG=false` и дефолтный `SECRET_KEY` вместе не дают приложению подняться: это
намеренно, иначе cookie сессии подписана ключом из публичного кода.

Пока `SMTP_HOST` пуст, а `DEBUG=false`, регистрация, сброс пароля и смена почты
ЗАКРЫТЫ: страницы отдают 404, ссылки на экране входа не показываются. Так и
задумано. Весь флоу держится на письме с кодом, и без релея ученик
зарегистрировался бы и остался с заблокированным аккаунтом. Появился релей:
вписать SMTP_* и перезапустить сервис, экраны включатся сами.

`TRUST_PROXY_HEADERS=true` имеет смысл, только если nginx передаёт адрес
клиента. В `location`, который проксирует приложение, должны быть:

```nginx
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
```

Без `X-Real-IP` лимит попыток входа посчитает всех посетителей одним адресом и
заблокирует вход всем сразу.

## 2. Диагностика перед выкладкой

Что именно отдать командой зависит от того, как приложение запущено, поэтому
сначала собираем факты:

```bash
systemctl list-units --type=service | grep -iE "study|uvicorn|gunicorn"
docker ps 2>/dev/null
ls -la /root /home/*/ 2>/dev/null | grep -i study
nginx -T 2>/dev/null | grep -A12 "server_name egesosite.ru"
# в каталоге приложения:
git -C <путь> status --short && git -C <путь> log --oneline -3
cat <путь>/.env 2>/dev/null | sed 's/=.*/=…/'      # только имена переменных
python3 -c "import sqlite3,sys;print(sqlite3.connect(sys.argv[1]).execute('select * from alembic_version').fetchone())" <путь к боевой базе>
```

## 3. Выкладка

```bash
# 1. Бэкап базы (SQLite копируем через .backup, а не cp: файл может быть занят)
sqlite3 /var/lib/studysite/studysite.db ".backup '/var/backups/studysite-$(date +%F-%H%M).db'"

# 2. Код
git -C <путь> fetch origin
git -C <путь> checkout <ветка или main>
git -C <путь> pull --ff-only

# 3. Зависимости (появились bcrypt и email-validator)
<путь>/.venv/bin/pip install -r <путь>/requirements.txt

# 4. Миграции 0005-0008: email у users, auth_codes, ширина логина, auth_rate_limits
cd <путь> && .venv/bin/alembic upgrade head

# 5. Перезапуск
systemctl restart <сервис>        # или docker compose up -d --build

# 6. Проверка
curl -s -o /dev/null -w "%{http_code}\n" https://egesosite.ru/login      # 200
curl -s -o /dev/null -w "%{http_code}\n" https://egesosite.ru/register   # 200
```

Старые аккаунты после миграции остаются подтверждёнными (`email_verified = 1`)
и входят по логину, как раньше. Их пароли на старом sha256 заменяются на bcrypt
при первом удачном входе, отдельных действий это не требует.

## 4. Проверка руками после выкладки

1. Вход старым аккаунтом (например, `admin`): должен пройти.
2. Регистрация нового: письмо с шестизначным кодом приходит на почту.
3. Ввод кода: аккаунт подтверждён и сразу вошёл.
4. Вход неподтверждённым аккаунтом: закрыт, на экране ссылка «Подтвердить почту».
5. `/forgot-password`: код приходит, новый пароль работает, старый нет.
6. `/profile`: смена имени и смена почты по коду на новый адрес.

Если письма не приходят, смотреть лог приложения: при пустом `SMTP_HOST`
письмо печатается туда целиком вместе с кодом, а при сбое релея в логе будет
причина отказа.

## 5. Откат

```bash
systemctl stop <сервис>
cp /var/backups/studysite-<метка>.db /var/lib/studysite/studysite.db
git -C <путь> checkout <прежний коммит>
systemctl start <сервис>
```

Схема базы при откате остаётся новой (`downgrade` у миграций есть, но на
боевой базе он удаляет колонки с данными, поэтому возвращаем именно бэкап).
