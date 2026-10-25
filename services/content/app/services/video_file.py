"""Файл видео-разбора: проверка формата и заливка в хранилище.

Разбор бывает у работы номера и у варианта, а правило для файла одно: допустимые
расширения, честный Content-Type и заливка потоком (разбор весит сотни мегабайт,
целиком в память его не поднять). Поэтому правило живёт отдельно, а не в одном из
двух сервисов.
"""

from pathlib import Path
from typing import BinaryIO

from app.core.config import Settings
from app.core.exceptions import ValidationError
from app.core.storage import put_object_stream

# Что принимаем как разбор. mp4 и webm браузер играет сам; mov кладём тоже —
# им часто отдаёт монтажная программа, а перекодировать его несложно потом.
ALLOWED_VIDEO_SUFFIXES = frozenset({".mp4", ".webm", ".mov", ".m4v"})

# Тип, с которым файл ляжет в хранилище. Браузер при выборе файла присылает его
# сам, но из скриптов и некоторых клиентов приходит обезличенный
# application/octet-stream, а `<video>` на таком может и не заиграть.
VIDEO_TYPE_BY_SUFFIX = {
    ".mp4": "video/mp4",
    ".m4v": "video/x-m4v",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
}
GENERIC_TYPES = frozenset({"", "application/octet-stream", "binary/octet-stream"})


def store_video(
    key_base: str,
    filename: str | None,
    stream: BinaryIO,
    content_type: str,
    settings: Settings,
) -> str:
    """Положить файл разбора в бакет и вернуть ключ объекта.

    Расширение берётся из имени загруженного файла и приклеивается к `key_base`:
    так ключ остаётся читаемым и предсказуемым (`videos/<номер>/<работа>.mp4`,
    `videos/variants/<слаг>.mp4`).
    """
    suffix = Path(filename or "").suffix.lower()
    if suffix not in ALLOWED_VIDEO_SUFFIXES:
        allowed = ", ".join(sorted(ALLOWED_VIDEO_SUFFIXES))
        raise ValidationError(f"разбор должен быть одного из форматов: {allowed}")

    key = f"{key_base}{suffix}"
    stored_type = (
        VIDEO_TYPE_BY_SUFFIX.get(suffix, "video/mp4")
        if content_type in GENERIC_TYPES
        else content_type
    )
    put_object_stream(key, stream, settings, stored_type)
    return key
