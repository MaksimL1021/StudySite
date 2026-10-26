# MinIO на процессоре без x86-64-v2.
#
# Официальный образ собран на базе, чья glibc требует набор инструкций
# x86-64-v2, и на старом (или урезанном гипервизором) процессоре падает сразу
# после запуска: «Fatal glibc error: CPU does not support x86-64-v2». Сам MinIO
# написан на Go и слинкован статически, то есть к glibc отношения не имеет:
# достаточно переложить его бинарь на основу попроще.
#
# Бинарь берётся из официального образа, но НЕ запускается на этапе сборки,
# поэтому ограничение процессора тут не мешает. Официальный канал скачивания
# (dl.min.io) закрыт и отвечает 410, так что образ остаётся единственным
# источником: если его нет локально, его переносят с машины, где он есть:
#   ssh <та машина> 'docker save quay.io/minio/minio:latest | gzip -1' \
#     | ssh <эта машина> 'gunzip | docker load'

FROM quay.io/minio/minio:latest AS upstream

FROM alpine:3.20

# Сертификаты нужны самому MinIO для исходящих https-запросов.
RUN apk add --no-cache ca-certificates

COPY --from=upstream /usr/bin/minio /usr/bin/minio

EXPOSE 9000 9001
ENTRYPOINT ["/usr/bin/minio"]
