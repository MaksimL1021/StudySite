#!/usr/bin/env bash
# Переключение сервера со старого сайта на новый стек.
#
# Запускать от root из каталога репозитория:
#   ssh egesosite
#   cd /root/egesosite && git pull --ff-only && bash deploy/switch.sh
#
# Скрипт идемпотентный: повторный запуск просто доводит стек до рабочего
# состояния. Старый сайт гасится ТОЛЬКО после успешной сборки образов, поэтому
# простой измеряется секундами, а не временем сборки.
set -euo pipefail

cd "$(dirname "$0")/.."
COMPOSE="docker compose -f docker-compose.prod.yml"

if [ "$(id -u)" -ne 0 ]; then
    echo "Нужен root: зайдите 'ssh egesosite' или 'sudo -i'." >&2
    exit 1
fi

echo "== проверки =="
for file in deploy/sql/init-app-role.sh deploy/sql/app-role.sql \
            deploy/backup.sh deploy/backup-media.sh deploy/backup.Dockerfile; do
    if [ ! -f "$file" ]; then
        echo "нет файла $file: сделайте git pull и повторите" >&2
        exit 1
    fi
done

missing=0
for key in SECRET_KEY POSTGRES_PASSWORD REDIS_PASSWORD S3_ACCESS_KEY S3_SECRET_KEY \
           APP_DB_PASSWORD BACKUP_PASSPHRASE DATABASE_URL SITE_DOMAIN \
           PROD_S3_ACCESS_KEY PROD_S3_SECRET_KEY; do
    if ! grep -qE "^$key=.+" .env; then
        echo "пусто в .env: $key" >&2
        missing=1
    fi
done
[ "$missing" -eq 0 ] || exit 1
echo "ок"

echo "== сборка образов (старый сайт в это время работает) =="
$COMPOSE build

echo "== гасим старый сайт: ему нужны порты 80 и 443 =="
systemctl disable --now studysite nginx 2>/dev/null || true

echo "== поднимаем новый =="
$COMPOSE up -d

# Шлюз читает сертификаты из своего тома, а не из /etc/letsencrypt хоста,
# поэтому выпущенный системным nginx сертификат нужно перенести туда один раз.
echo "== сертификат =="
volume="$(docker volume ls -q | grep letsencrypt | head -1 || true)"
if [ -n "$volume" ] && [ -d /etc/letsencrypt/live ]; then
    docker run --rm -v "$volume":/dst -v /etc/letsencrypt:/src:ro alpine \
        sh -c 'cp -a /src/. /dst/'
    $COMPOSE up -d --force-recreate gateway
    echo "перенесён из /etc/letsencrypt"
else
    echo "сертификата нет: сайт останется на http, выпустить можно так:"
    echo "  $COMPOSE run --rm certbot && $COMPOSE up -d --force-recreate gateway"
fi

sleep 8
echo "== контейнеры =="
$COMPOSE ps --format '{{.Name}}\t{{.State}}'

echo "== проверка =="
code="$(curl -s -o /dev/null -w '%{http_code}' http://localhost/ || true)"
echo "http://localhost/ -> $code"

problems="$($COMPOSE ps --status restarting --status exited --format '{{.Name}}' || true)"
if [ -n "$problems" ]; then
    echo "не поднялись: $problems" >&2
    echo "лог: $COMPOSE logs --tail 40 <имя>" >&2
    exit 1
fi
echo "готово"
