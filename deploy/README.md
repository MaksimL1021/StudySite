# Выкладка на сервер (egesosite.ru)

Сервер: `2.27.54.62`, Ubuntu 24.04. Домен `egesosite.ru` уже указывает на него.

Сейчас там работает СТАРЫЙ сайт: uvicorn под systemd (`studysite.service`) и
системный nginx. Новый стек это docker compose со своим шлюзом, которому нужны
порты 80 и 443, поэтому переключение означает остановку старого сайта.

## 0. Что переживёт переключение, а что нет

Старое приложение и его данные остаются на диске (база в
`/home/maks/studysite-data`, бэкапы в `/home/maks/studysite-backups`, файлы задач
в рабочей копии). Новый сайт ими не пользуется: контент берётся из MinIO, а
аккаунты заводятся заново.

Прогресс учеников со старого сайта не переносится: там другие задачи и другие
ключи отметок.

## 1. Докер и репозиторий

```bash
# docker, если его ещё нет
curl -fsSL https://get.docker.com | sh

# read-only deploy key, которым сервер тянет репозиторий
ssh-keygen -t ed25519 -f /root/.ssh/egesosite_deploy -N ''
cat /root/.ssh/egesosite_deploy.pub
# ↑ добавить в GitHub: репозиторий → Settings → Deploy keys → Add (без write access)

cat >> /root/.ssh/config <<'CFG'
Host github-egesosite
    HostName github.com
    User git
    IdentityFile /root/.ssh/egesosite_deploy
    IdentitiesOnly yes
CFG

git clone github-egesosite:MaksimL1021/StudySite.git /root/egesosite
cd /root/egesosite
```

## 2. .env

```bash
cp .env.example .env
```

Заполнить обязательное:

- `SECRET_KEY` — `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`;
- `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` — свои длинные строки;
- `APP_DB_PASSWORD` — пароль роли `sfc_app`, под которой сервисы ходят в базу в
  рантайме. На чистом кластере роль заводится сама при первом старте postgres
  (`deploy/sql/init-app-role.sh`). `DATABASE_URL` должен указывать именно на неё:
  `postgresql+asyncpg://sfc_app:<APP_DB_PASSWORD>@postgres:5432/sfc`. Суперюзер
  `sfc` остаётся для бэкапов и ручного psql: сервисам его права не нужны, а с
  ними любая будущая ошибка означала бы полный доступ к базе;
- `BACKUP_PASSPHRASE` — пароль шифрования бэкапов базы и медиа;
- `SITE_DOMAIN=egesosite.ru` и `SITE_URL=https://egesosite.ru`;
- `S3_ENDPOINT=https://egesosite.ru` — это адрес для БРАУЗЕРА ученика: по нему
  открываются подписанные ссылки на картинки и разборы, и схема обязана совпадать
  со схемой сайта, иначе браузер заблокирует их как смешанный контент;
- `PROD_S3_*` — креды боевого MinIO проекта SFC, откуда наливается контент.

## 3. Переключение одной командой

Шаги 3 и 4 делает `deploy/switch.sh`: проверяет файлы и `.env`, собирает образы,
гасит старый сайт, поднимает стек и переносит сертификат.

```bash
cd /root/egesosite && git pull --ff-only && bash deploy/switch.sh
```

Дальше в этом разделе то же самое руками.

## 3a. Освободить порты 80 и 443

```bash
systemctl stop studysite
systemctl disable studysite
systemctl stop nginx
systemctl disable nginx
```

Старый сертификат Let's Encrypt остаётся в `/etc/letsencrypt` и будет
подхвачен контейнером шлюза: он монтирует тот же каталог.

## 3b. Образ MinIO

Официальный образ MinIO не тянется из реестров (Docker Hub закрыт, quay.io
отвечает 401), поэтому его переносят с машины, где он уже есть:

```bash
# со своего ноутбука
ssh -i ~/.ssh/sfc_xorek root@212.113.109.16 'docker save quay.io/minio/minio:latest | gzip -1' \
  | ssh egesosite 'gunzip | docker load'
```

Запускается он не напрямую: у этого сервера процессор без x86-64-v2, а база
официального образа требует его и падает с «Fatal glibc error». Поэтому compose
собирает свой образ (`deploy/minio.Dockerfile`), перекладывая статический
бинарь MinIO на alpine. Перенесённый образ нужен как источник этого бинаря.

## 4. Поднять стек

```bash
cd /root/egesosite
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
```

Шлюз умеет стартовать и без сертификата: пока его нет, сайт отдаётся по голому
http, иначе ACME-проверку было бы нечем пройти. Если сертификата на домен нет:

```bash
docker compose -f docker-compose.prod.yml run --rm certbot
docker compose -f docker-compose.prod.yml up -d --force-recreate gateway
```

## 5. Контент

Картинки задач, приложенные файлы и слепок контента тянутся из боевого MinIO
проекта SFC (нужны `PROD_S3_*` в `.env`):

```bash
docker compose -f docker-compose.prod.yml exec content python -m app.sync_local
```

Видео-разборы по умолчанию не тянутся (это десятки гигабайт). Нужны:

```bash
docker compose -f docker-compose.prod.yml exec content python -m app.sync_local --with-videos
```

## 6. Первый админ

Через API аккаунт завести нельзя: для этого уже нужен админ. Поэтому первый
заводится руками.

```bash
# пароль в виде bcrypt-хэша
docker compose -f docker-compose.prod.yml exec auth python -c \
  "from app.core.security import hash_password; print(hash_password('ПАРОЛЬ'))"

docker compose -f docker-compose.prod.yml exec postgres psql -U sfc -d sfc -c \
  "insert into users (id, email, hashed_password, full_name, role, is_active, is_verified, created_at)
   values (gen_random_uuid(), 'you@example.com', 'ХЭШ', 'Админ', 'admin', true, true, now());"
```

Дальше учеников заводите из интерфейса: профиль курса → «Пользователи» →
«Завести ученика».

## 7. Автодеплой

Workflow `.github/workflows/deploy.yml` после каждого пуша в main заходит по ssh,
делает `git reset --hard origin/main` и поднимает compose. Нужны секреты в
Settings → Secrets → Actions:

- `DEPLOY_HOST` — `2.27.54.62`;
- `DEPLOY_USER` — `root`;
- `DEPLOY_SSH_KEY` — приватный ключ, которым CI заходит на сервер. Это отдельный
  ключ, не тот, которым сервер тянет репозиторий: его можно отозвать независимо.

```bash
# на своей машине
ssh-keygen -t ed25519 -f ~/.ssh/egesosite_ci -N ''
ssh-copy-id -i ~/.ssh/egesosite_ci.pub root@2.27.54.62
cat ~/.ssh/egesosite_ci        # содержимое → секрет DEPLOY_SSH_KEY
```

## 8. Проверка

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://egesosite.ru/        # 307 на курс
curl -s -o /dev/null -w "%{http_code}\n" https://egesosite.ru/login   # 200
```

Руками: войти админом, завести тестового ученика, открыть номер и убедиться, что
картинки задач грузятся (это проверка того, что `S3_ENDPOINT` указан доменом, а
не адресом контейнера).

## Откат

Старый сайт остаётся на диске и поднимается обратно двумя командами:

```bash
docker compose -f /root/egesosite/docker-compose.prod.yml down
systemctl enable --now nginx studysite
```
