#!/bin/sh
# Ежедневный дамп боевой базы с ротацией.
#
# Запускается контейнером `backup` из docker-compose.prod.yml и больше ничем:
# внутри обычный цикл со sleep. Расписание живёт в репозитории и уезжает
# автодеплоем, в отличие от systemd-таймера, который пришлось бы ставить руками
# и который не видно ни в `docker compose ps`, ни в логах стека.
#
# Порядок внутри витка важен: сначала снимается новый дамп и проверяется на
# читаемость, и только потом удаляются старые. Наоборот нельзя: ночной сбой
# (кончилось место, не поднялся постгрес) съел бы единственную копию.
#
# Дамп шифруется, если задан BACKUP_PASSPHRASE. В нём персональные данные
# учеников: почты, имена, хэши паролей. Проверка читаемости идёт ДО шифрования -
# после неё файл уже непрозрачный, и `pg_restore --list` по нему ничего не
# скажет. Расшифровать: см. deploy/README.md, раздел про бэкапы.
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_KEEP="${BACKUP_KEEP:-2}"
BACKUP_INTERVAL="${BACKUP_INTERVAL:-86400}"
# После неудачи ждём меньше суток: разовая осечка не должна стоить целого дня
# без свежей копии.
BACKUP_RETRY_INTERVAL="${BACKUP_RETRY_INTERVAL:-900}"
PREFIX="sfc-db-"
# Параметры шифрования продублированы в README (командой расшифровки) - меняешь
# здесь, поправь и там, иначе старые копии перестанут открываться.
ENC_ARGS="-aes-256-cbc -md sha512 -pbkdf2 -iter 200000 -salt"

log() {
    echo "$(date -u '+%Y-%m-%d %H:%M:%S') backup: $*"
}

dump_once() {
    # Секунды в имени обязательны: без них два дампа внутри одной минуты
    # (например два `restart backup` подряд) молча затирают друг друга.
    stamp=$(date -u '+%Y%m%d-%H%M%S')
    tmp="$BACKUP_DIR/.$PREFIX$stamp.dump.part"
    final="$BACKUP_DIR/$PREFIX$stamp.dump"

    if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
        final="$final.enc"
    fi

    rm -f "$tmp"
    if ! pg_dump -Fc -f "$tmp"; then
        log "ОШИБКА: pg_dump не отработал, старые копии оставлены как есть"
        rm -f "$tmp"
        return 1
    fi
    # Дамп, который не читается, бесполезен, а по размеру файла этого не видно.
    if ! pg_restore --list "$tmp" >/dev/null 2>&1; then
        log "ОШИБКА: дамп не читается, выбрасываем его и оставляем старые копии"
        rm -f "$tmp"
        return 1
    fi
    if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
        # shellcheck disable=SC2086
        if ! openssl enc $ENC_ARGS -pass env:BACKUP_PASSPHRASE -in "$tmp" -out "$tmp.enc"; then
            log "ОШИБКА: не удалось зашифровать дамп, старые копии оставлены как есть"
            rm -f "$tmp" "$tmp.enc"
            return 1
        fi
        rm -f "$tmp"
        mv "$tmp.enc" "$final"
    else
        log "ВНИМАНИЕ: BACKUP_PASSPHRASE не задан, дамп кладётся НЕзашифрованным"
        mv "$tmp" "$final"
    fi
    log "снят $(basename "$final"), $(du -h "$final" | cut -f1)"
}

rotate() {
    keep="$BACKUP_KEEP"
    # KEEP=0 означало бы «снять дамп и тут же стереть», так что ниже одной не опускаемся.
    [ "$keep" -lt 1 ] && keep=1
    # И .dump, и .dump.enc: после включения шифрования в каталоге какое-то
    # время лежат оба вида, и ротация должна считать их одной очередью.
    ls -1t "$BACKUP_DIR/$PREFIX"*.dump "$BACKUP_DIR/$PREFIX"*.dump.enc 2>/dev/null |
        tail -n "+$((keep + 1))" | while read -r old; do
        rm -f "$old"
        log "удалён старый $(basename "$old")"
    done
}

mkdir -p "$BACKUP_DIR"
log "старт: раз в ${BACKUP_INTERVAL}s, храним ${BACKUP_KEEP} копий в ${BACKUP_DIR}"

while true; do
    if dump_once; then
        rotate
        sleep "$BACKUP_INTERVAL"
    else
        log "повтор через ${BACKUP_RETRY_INTERVAL}s"
        sleep "$BACKUP_RETRY_INTERVAL"
    fi
done
