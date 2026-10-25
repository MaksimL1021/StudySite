"""Налить локальный MinIO контентом с боевого: картинки, файлы и сид задач.

Боевой MinIO — единственный источник истины по контенту. Локальный это его копия:
в неё можно писать из админки сколько угодно, прод от этого не страдает.

    docker compose -f docker-compose.local.yml exec content python -m app.pull_content

Креды источника берутся из `.env` (PROD_S3_*), приёмник — локальный MinIO по имени
сервиса в compose-сети. Копируются только те объекты, которых нет или которые
отличаются размером, поэтому повторный запуск дешёвый.

Сторонний клиент (mc) намеренно не нужен: boto3 в сервисе уже есть.
"""

import argparse
import contextlib
import os
import time
from pathlib import PurePosixPath

import boto3
from botocore.client import BaseClient, Config

from app.core.config import get_settings

# Внутри compose-сети локальный MinIO зовётся по имени сервиса. S3_ENDPOINT для
# этого не годится: он должен быть адресом для БРАУЗЕРА (localhost), а из
# контейнера localhost — это сам контейнер.
DEFAULT_TARGET = "http://minio:9000"

# Префикс видео-разборов: по умолчанию их не тянем, см. copy_content.
VIDEO_PREFIX = "videos/"
# Слепок базы: его копируем всегда, см. copy_content.
SEED_PREFIX = "_seed/"

# Полтысячи объектов едут через интернет, и одиночный обрыв соединения — норма, а не
# повод начинать заново. Повторяем объект несколько раз, а что не вышло даже так,
# перечисляем в конце: повторный запуск докачает только их.
ATTEMPTS = 3

# У объектов, приехавших когда-то зеркалированием из Яндекса, тип записан как
# binary/octet-stream. Браузер такие картинки всё равно рисует (определяет по
# содержимому), но копию делаем чистой: тип берём по расширению ключа.
GENERIC_TYPES = frozenset({"binary/octet-stream", "application/octet-stream", ""})
TYPE_BY_SUFFIX = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".txt": "text/plain; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
    ".jsonl": "application/x-ndjson",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".ods": "application/vnd.oasis.opendocument.spreadsheet",
}


def _content_type(key: str, source_type: str) -> str:
    """Тип объекта: от источника, а если он обезличенный — по расширению ключа."""
    if source_type not in GENERIC_TYPES:
        return source_type
    return TYPE_BY_SUFFIX.get(PurePosixPath(key).suffix.lower(), "application/octet-stream")


def _client(endpoint: str, access_key: str, secret_key: str) -> BaseClient:
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name="us-east-1",
        # path-style ЯВНО, как в app/core/storage.py: с доменным адресом хранилища
        # (https://media.<домен>) автовыбор botocore мог бы уехать на virtual-host
        # и постучаться в несуществующий поддомен <бакет>.media.<домен>.
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    )


def _sizes(client: BaseClient, bucket: str) -> dict[str, int]:
    """Ключ → размер для всего бакета (нужен, чтобы не копировать одно и то же)."""
    sizes: dict[str, int] = {}
    token: str | None = None
    while True:
        kwargs: dict[str, object] = {"Bucket": bucket, "MaxKeys": 1000}
        if token:
            kwargs["ContinuationToken"] = token
        page = client.list_objects_v2(**kwargs)
        for obj in page.get("Contents", []):
            sizes[str(obj["Key"])] = int(obj["Size"])
        if not page.get("IsTruncated"):
            return sizes
        token = str(page["NextContinuationToken"])


def copy_content(*, target: str = "", force: bool = False, with_videos: bool = False) -> bool:
    """Скопировать объекты с боевого MinIO в локальный. True — всё доехало.

    Видео-разборы по умолчанию пропускаются: сейчас это 8 МБ, но курс целиком
    на видео это десятки гигабайт, и тянуть их каждому разработчику незачем.
    Вариант без файла разбора честно покажет пунктирную рамку (см. seed_variants).
    """
    source_endpoint = os.environ.get("PROD_S3_ENDPOINT", "")
    source_key = os.environ.get("PROD_S3_ACCESS_KEY", "")
    source_secret = os.environ.get("PROD_S3_SECRET_KEY", "")
    if not (source_endpoint and source_key and source_secret):
        raise SystemExit("задай PROD_S3_ENDPOINT / PROD_S3_ACCESS_KEY / PROD_S3_SECRET_KEY в .env")
    settings = get_settings()
    source_bucket = os.environ.get("PROD_S3_BUCKET") or settings.s3_bucket

    source = _client(source_endpoint, source_key, source_secret)
    target_endpoint = target or settings.s3_internal_endpoint or DEFAULT_TARGET
    target_client = _client(target_endpoint, settings.s3_access_key, settings.s3_secret_key)
    # Бакет может уже быть — это норма, ошибку создания глотаем.
    with contextlib.suppress(Exception):
        target_client.create_bucket(Bucket=settings.s3_bucket)

    have = _sizes(target_client, settings.s3_bucket)
    want = _sizes(source, source_bucket)
    if not with_videos:
        skipped = [k for k in want if k.startswith(VIDEO_PREFIX)]
        for key in skipped:
            del want[key]
        if skipped:
            print(f"видео-разборы пропущены ({len(skipped)} шт.), нужны — добавь --with-videos")
    # Картинки и файлы сверяем по размеру: их сотни мегабайт, а меняются они редко
    # и всегда вместе с размером. Слепок базы (`_seed/`) так сверять нельзя: правка
    # названия работы на такое же по длине даёт файл того же размера, и разработчик
    # молча остался бы со старым контентом. Он весит пару мегабайт, тянем всегда.
    todo = [
        k for k, size in want.items() if force or k.startswith(SEED_PREFIX) or have.get(k) != size
    ]
    print(f"на сервере {len(want)} объектов, локально {len(have)}, скопировать {len(todo)}")

    failed: list[str] = []
    for done, key in enumerate(todo, 1):
        for attempt in range(1, ATTEMPTS + 1):
            try:
                obj = source.get_object(Bucket=source_bucket, Key=key)
                # Тип переносим как есть: по нему браузер решает, рисовать картинку
                # или скачивать файл. Без него всё приезжает как octet-stream.
                target_client.put_object(
                    Bucket=settings.s3_bucket,
                    Key=key,
                    Body=obj["Body"].read(),
                    ContentType=_content_type(key, obj.get("ContentType", "")),
                )
                break
            except Exception as exc:  # noqa: BLE001 — сеть; решаем по числу попыток
                if attempt == ATTEMPTS:
                    failed.append(key)
                    print(f"  не вышло: {key} ({exc})")
                else:
                    time.sleep(attempt)
        if done % 50 == 0 or done == len(todo):
            print(f"  скопировано {done}/{len(todo)}")

    if failed:
        print(f"не скопировано объектов: {len(failed)} — запусти ещё раз, докачает только их")
        return False
    print("объекты скопированы")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Скопировать контент с боевого MinIO в локальный")
    parser.add_argument(
        "--target",
        default="",
        help="адрес локального MinIO (по умолчанию S3_INTERNAL_ENDPOINT из настроек)",
    )
    parser.add_argument(
        "--force", action="store_true", help="перезалить всё, а не только отличающееся по размеру"
    )
    parser.add_argument(
        "--with-videos", action="store_true", help="тянуть и видео-разборы (десятки гигабайт)"
    )
    args = parser.parse_args()
    ok = copy_content(target=args.target, force=args.force, with_videos=args.with_videos)
    if ok:
        print("если таблицы пусты, сид подхватится на старте content; иначе — app.sync_local")


if __name__ == "__main__":
    main()
