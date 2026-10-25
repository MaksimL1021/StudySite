#!/bin/sh
# Еженедельный архив тома MinIO: картинки задач, приложенные файлы, видео-разборы.
#
# Зачем отдельно от дампа базы: база это единицы мегабайт и снимается ежедневно,
# а контент это сотни мегабайт (с видео будут десятки гигабайт) и меняется
# редко. Складывать их в один цикл значило бы либо тащить контент каждую ночь,
# либо снимать базу раз в неделю.
#
# ВАЖНО, и этим архив принципиально отличается от дампа базы: он лежит на ТОМ ЖЕ
# диске, что и оригинал. От потери диска это не спасает, спасает только от
# случайного удаления объектов. Настоящая копия появляется, когда архив стянут с
# сервера (deploy/README.md, раздел про бэкапы).
set -eu

SRC="${MEDIA_SRC:-/media}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
MEDIA_KEEP="${MEDIA_KEEP:-1}"
MEDIA_INTERVAL="${MEDIA_INTERVAL:-604800}"
MEDIA_RETRY_INTERVAL="${MEDIA_RETRY_INTERVAL:-3600}"
PREFIX="sfc-media-"
ENC_ARGS="-aes-256-cbc -md sha512 -pbkdf2 -iter 200000 -salt"

log() {
    echo "$(date -u '+%Y-%m-%d %H:%M:%S') media-backup: $*"
}

# Хватит ли места. Диск у сервера маленький, а контент растёт видео: архив,
# который не влез, оставил бы без места ВЕСЬ стек, включая базу. Поэтому лучше
# пропустить виток и сказать об этом, чем уронить сервер ночью.
enough_space() {
    need=$(du -sk "$SRC" 2>/dev/null | cut -f1)
    free=$(df -Pk "$BACKUP_DIR" | awk 'NR==2 {print $4}')
    # Архив несжатый, так что он примерно равен исходнику; закладываем десять
    # процентов сверху на служебные заголовки tar и округления.
    want=$((need + need / 10))
    [ "$free" -gt "$want" ] && return 0
    log "ПРОПУСК: нужно ~${want}K, свободно ${free}K"
    return 1
}

dump_once() {
    enough_space || return 1
    stamp=$(date -u '+%Y%m%d-%H%M%S')
    tmp="$BACKUP_DIR/.$PREFIX$stamp.tar.part"
    final="$BACKUP_DIR/$PREFIX$stamp.tar"
    [ -n "${BACKUP_PASSPHRASE:-}" ] && final="$final.enc"

    rm -f "$tmp"
    # Без сжатия намеренно: в томе лежат PNG и видео, они уже сжаты, и gzip
    # выгадывает проценты, а тратит минуты процессора на каждый гигабайт.
    if ! tar -cf "$tmp" -C "$SRC" .; then
        log "ОШИБКА: tar не отработал, старые копии оставлены как есть"
        rm -f "$tmp"
        return 1
    fi
    # Битый архив по размеру не отличить от целого.
    if ! tar -tf "$tmp" >/dev/null 2>&1; then
        log "ОШИБКА: архив не читается, выбрасываем его и оставляем старые копии"
        rm -f "$tmp"
        return 1
    fi

    if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
        # shellcheck disable=SC2086
        if ! openssl enc $ENC_ARGS -pass env:BACKUP_PASSPHRASE -in "$tmp" -out "$tmp.enc"; then
            log "ОШИБКА: не удалось зашифровать архив, старые копии оставлены как есть"
            rm -f "$tmp" "$tmp.enc"
            return 1
        fi
        rm -f "$tmp"
        mv "$tmp.enc" "$final"
    else
        log "ВНИМАНИЕ: BACKUP_PASSPHRASE не задан, архив кладётся НЕзашифрованным"
        mv "$tmp" "$final"
    fi
    log "снят $(basename "$final"), $(du -h "$final" | cut -f1)"
}

rotate() {
    keep="$MEDIA_KEEP"
    [ "$keep" -lt 1 ] && keep=1
    ls -1t "$BACKUP_DIR/$PREFIX"*.tar "$BACKUP_DIR/$PREFIX"*.tar.enc 2>/dev/null |
        tail -n "+$((keep + 1))" | while read -r old; do
        rm -f "$old"
        log "удалён старый $(basename "$old")"
    done
}

mkdir -p "$BACKUP_DIR"
log "старт: раз в ${MEDIA_INTERVAL}s, храним ${MEDIA_KEEP} копий в ${BACKUP_DIR}"

while true; do
    if dump_once; then
        rotate
        sleep "$MEDIA_INTERVAL"
    else
        log "повтор через ${MEDIA_RETRY_INTERVAL}s"
        sleep "$MEDIA_RETRY_INTERVAL"
    fi
done
