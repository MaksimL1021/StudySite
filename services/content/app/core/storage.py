"""S3-совместимое хранилище: подписанные ссылки на объекты контента.

Сервис НЕ проксирует байты: клиенту отдаётся коротко-живущая подписанная ссылка,
а сам объект (картинка задания, позже видео) тянется прямо из хранилища. Ключи и
ответы остаются на сервере. В проде меняются только креды/endpoint в настройках.

Адресов у хранилища два, и путать их нельзя. `s3_endpoint` — браузерный: по нему
подписываются ссылки, которые открывает ученик, поэтому там стоит localhost или
публичный IP. `s3_internal_endpoint` — адрес для самого сервиса: из контейнера
localhost ведёт в сам контейнер, а класть и удалять объекты сервис должен сам.
"""

from functools import lru_cache
from typing import BinaryIO

import boto3
from botocore.client import BaseClient, Config
from botocore.exceptions import ClientError

from app.core.config import Settings, get_settings


def _make_client(endpoint: str) -> BaseClient:
    """boto3-клиент на конкретный адрес хранилища."""
    s = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=s.s3_access_key,
        aws_secret_access_key=s.s3_secret_key,
        region_name=s.s3_region,
        use_ssl=s.s3_secure,
        # path-style ЯВНО: ссылка должна быть <endpoint>/<бакет>/<ключ>. На
        # автовыборе botocore волен переехать на virtual-host (<бакет>.<endpoint>),
        # и с доменным endpoint'ом (https://media.<домен>) это дало бы ссылку на
        # несуществующий поддомен: ни DNS-записи, ни сертификата у него нет.
        # Пока endpoint был голым IP, вопрос не стоял: по IP такой стиль невозможен.
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    )


@lru_cache
def _client() -> BaseClient:
    """Клиент для подписи ссылок: адрес такой, каким его откроет браузер."""
    return _make_client(get_settings().s3_endpoint)


@lru_cache
def _internal_client() -> BaseClient:
    """Клиент для собственных операций сервиса (положить, забрать, удалить)."""
    s = get_settings()
    return _make_client(s.s3_internal_endpoint or s.s3_endpoint)


def presigned_get_url(
    key: str,
    settings: Settings,
    *,
    download_name: str | None = None,
    ttl: int | None = None,
) -> str:
    """Подписанная GET-ссылка на объект бакета (живёт ``s3_url_ttl`` секунд).

    ``download_name`` проставляет Content-Disposition: attachment — браузер сразу
    скачивает файл под этим именем вместо открытия вкладки (нужно для приложенных
    .txt с входными данными задачи).

    ``ttl`` перебивает общий срок. Нужен разборам: они дороже всего остального,
    что лежит в бакете, и дольше всего живут пересланной ссылкой.
    """
    params: dict[str, str] = {"Bucket": settings.s3_bucket, "Key": key}
    if download_name:
        params["ResponseContentDisposition"] = f'attachment; filename="{download_name}"'
    url = _client().generate_presigned_url(
        "get_object",
        Params=params,
        ExpiresIn=ttl if ttl is not None else settings.s3_url_ttl,
    )
    return str(url)


def get_object_bytes(key: str, settings: Settings) -> bytes | None:
    """Скачать объект целиком; None, если ключа нет (для сид-файлов и т.п.)."""
    try:
        obj = _internal_client().get_object(Bucket=settings.s3_bucket, Key=key)
    except ClientError:
        return None
    body: bytes = obj["Body"].read()
    return body


def object_tag(key: str, settings: Settings) -> str | None:
    """ETag объекта; None, если ключа нет.

    Голова, а не тело: ключом может быть видео-разбор на сотни мегабайт, и качать
    его только ради проверки нельзя. По ETag локальный стек понимает, что слепок
    контента в бакете сменился и его пора перезалить (см. app/sync_local.py).
    """
    try:
        head = _internal_client().head_object(Bucket=settings.s3_bucket, Key=key)
    except ClientError:
        return None
    return str(head.get("ETag", ""))


def object_exists(key: str, settings: Settings) -> bool:
    """Есть ли объект в бакете."""
    return object_tag(key, settings) is not None


def put_object_bytes(key: str, data: bytes, settings: Settings, content_type: str) -> None:
    """Залить объект в бакет (для сид-файлов, не картинок задач)."""
    _internal_client().put_object(
        Bucket=settings.s3_bucket, Key=key, Body=data, ContentType=content_type
    )


def put_object_stream(key: str, stream: BinaryIO, settings: Settings, content_type: str) -> None:
    """Залить объект потоком, не поднимая его целиком в память.

    Нужно для видео-разборов: файл разбора идёт на сотни мегабайт, и читать его
    в память целиком (как картинки) нельзя. boto3 сам режет поток на части и
    докачивает их по отдельности.
    """
    _internal_client().upload_fileobj(
        stream,
        settings.s3_bucket,
        key,
        ExtraArgs={"ContentType": content_type},
    )


def copy_object(src_key: str, dst_key: str, settings: Settings) -> None:
    """Скопировать объект внутри бакета на новый ключ (например, при переносе
    номера ЕГЭ на другое место — см. app.renumber)."""
    _internal_client().copy_object(
        Bucket=settings.s3_bucket,
        Key=dst_key,
        CopySource={"Bucket": settings.s3_bucket, "Key": src_key},
    )


def delete_object(key: str, settings: Settings) -> None:
    """Удалить объект из бакета."""
    _internal_client().delete_object(Bucket=settings.s3_bucket, Key=key)
