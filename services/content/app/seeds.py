"""Общее для сидов контента: откуда брать строки.

Источник истины по контенту — боевая база, и её слепок лежит в бакете рядом с
картинками (`_seed/*`). Файлы в `app/data/` остались как запасной вариант: это
первоначальный перенос данных из кода фронта, им наполняется окружение, где
слепка в бакете ещё нет (чистая установка, пустой локальный MinIO).
"""

import json
from pathlib import Path
from typing import Any

from app.core.config import Settings
from app.core.storage import get_object_bytes

SEED_FILES = Path(__file__).with_name("data")


def load_seed_rows(
    key: str, fallback: Path, settings: Settings
) -> tuple[list[dict[str, Any]] | None, str]:
    """Строки сида и откуда они взялись; (None, …) — сида нет нигде."""
    raw = get_object_bytes(key, settings)
    if raw is not None:
        rows: list[dict[str, Any]] = json.loads(raw.decode("utf-8"))
        return rows, "бакет"
    if fallback.exists():
        rows = json.loads(fallback.read_text(encoding="utf-8"))
        return rows, f"файл {fallback.name}"
    return None, "нигде"
