#!/usr/bin/env bash
# Стянуть копии с сервера на свою машину. Запускать У СЕБЯ, не на сервере.
#
# Это и есть момент, когда копия становится настоящей копией: всё, что лежит в
# томе `backups`, живёт на том же диске, что и оригинал, и от смерти диска не
# спасает. Скрипт ничего не удаляет на сервере.
#
#   ./deploy/fetch-backups.sh                 # всё, что есть, в ./backups-<дата>
#   ./deploy/fetch-backups.sh ~/sfc-backups   # в свой каталог
#
# Переменные: SFC_HOST (root@<ip или домен>), SFC_KEY (путь к ssh-ключу).
set -euo pipefail

HOST="${SFC_HOST:-root@212.113.109.16}"
KEY="${SFC_KEY:-$HOME/.ssh/sfc_xorek}"
DEST="${1:-backups-$(date +%F)}"

mkdir -p "$DEST"
echo "Что лежит на сервере:"
ssh -i "$KEY" "$HOST" \
    'docker run --rm -v sfc_backups:/b alpine ls -lh /b' | tail -n +2

echo
echo "Тяну в $DEST ..."
# Через tar одним потоком: файлы лежат в именованном томе, а не на хосте, так
# что scp по ним не пройдёт.
ssh -i "$KEY" "$HOST" \
    'docker run --rm -v sfc_backups:/b alpine tar -cf - -C /b .' | tar -xf - -C "$DEST"

echo
ls -lh "$DEST"
cat <<'NOTE'

Расшифровать (.enc): пароль тот же, что BACKUP_PASSPHRASE в .env на сервере.

  openssl enc -d -aes-256-cbc -md sha512 -pbkdf2 -iter 200000 \
    -pass env:BACKUP_PASSPHRASE -in sfc-db-....dump.enc -out sfc-db-....dump

Проверить дамп, не восстанавливая:  pg_restore --list sfc-db-....dump
NOTE
