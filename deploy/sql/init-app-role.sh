#!/bin/sh
# Заводит роль sfc_app на ЧИСТОМ кластере: образ postgres выполняет всё из
# /docker-entrypoint-initdb.d при первой инициализации данных.
#
# На существующем сервере это не сработает (initdb на готовом volume не
# запускается) — там app-role.sql применяется руками один раз, см. deploy/README.md.
set -eu

if [ -z "${APP_DB_PASSWORD:-}" ]; then
    echo "init-app-role: APP_DB_PASSWORD не задан, роль sfc_app не создана;"
    echo "init-app-role: сервисы будут ходить в базу суперюзером, см. deploy/README.md"
    exit 0
fi

psql -v ON_ERROR_STOP=1 -v pw="$APP_DB_PASSWORD" \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -f /opt/sfc/app-role.sql
