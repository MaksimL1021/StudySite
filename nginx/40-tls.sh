#!/bin/sh
# Выбор режима прод-шлюза: есть сертификат — https, нет — голый http.
#
# Образ nginx сам прогоняет всё из /docker-entrypoint.d на старте контейнера
# (после своего 20-envsubst-on-templates.sh, поэтому шаблон default.conf к этому
# моменту уже развёрнут). Скрипт идемпотентный: его же дёргает петля перезагрузки
# 50-reload.sh, так что выпущенный позже сертификат подхватится сам.
#
# Смысл всей этой развилки: шлюз обязан стартовать и БЕЗ сертификата. Иначе на
# чистом сервере стек не поднять (выпускать сертификат нечем: ACME-проверка идёт
# по http через этот же шлюз), а автодеплой, который гоняет `up -d --build` на
# каждый пуш в main, ронял бы сайт при любой заминке с certbot.
set -eu

MODE_DIR=/etc/nginx/mode
mkdir -p "$MODE_DIR"
rm -f "$MODE_DIR"/tls.conf "$MODE_DIR"/redirect.inc "$MODE_DIR"/site.inc

DOMAIN="${SITE_DOMAIN:-}"
LIVE="/etc/letsencrypt/live/$DOMAIN"

if [ -n "$DOMAIN" ] && [ -s "$LIVE/fullchain.pem" ] && [ -s "$LIVE/privkey.pem" ]; then
    # :443 для сайта и www + 301 с http. S3_BUCKET нужен маршруту хранилища:
    # ссылки path-style, бакет это первый сегмент пути.
    envsubst '${SITE_DOMAIN} ${S3_BUCKET}' < /etc/nginx/tls.conf.template > "$MODE_DIR/tls.conf"
    printf '%s\n' 'location / { return 301 https://$host$request_uri; }' > "$MODE_DIR/redirect.inc"
    echo "40-tls.sh: сертификат на $DOMAIN на месте, домен уходит на https"
else
    # Сертификата ещё нет: домен отдаёт сайт по http, ACME-проверке есть куда прийти.
    printf '%s\n' 'include /etc/nginx/routes.inc;' > "$MODE_DIR/site.inc"
    echo "40-tls.sh: сертификата на '${DOMAIN:-?}' нет, домен пока по http (см. deploy/README.md, раздел «Домен + HTTPS»)"
fi
