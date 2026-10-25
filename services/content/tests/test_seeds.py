"""Откуда сид берёт строки: бакет важнее файла в git."""

import json
from pathlib import Path

import pytest
from app import seeds
from app.core.config import Settings


@pytest.fixture
def settings() -> Settings:
    return Settings(
        database_url="postgresql+asyncpg://test/test",
        secret_key="test-secret-key-do-not-use-in-prod",
        s3_bucket="test",
        s3_access_key="key",
        s3_secret_key="secret",
        s3_endpoint="http://localhost:9000",
    )


def test_prefers_the_bucket_over_the_file(
    tmp_path: Path, settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Слепок с прода всегда свежее файла из git, иначе сид возил бы старые данные."""
    fallback = tmp_path / "seed.json"
    fallback.write_text(json.dumps([{"title": "из git"}]), encoding="utf-8")
    monkeypatch.setattr(
        seeds, "get_object_bytes", lambda key, s: b'[{"title": "\\u0438\\u0437 bucket"}]'
    )

    rows, source = seeds.load_seed_rows("_seed/x.json", fallback, settings)

    assert rows == [{"title": "из bucket"}]
    assert source == "бакет"


def test_falls_back_to_the_file_when_the_bucket_is_empty(
    tmp_path: Path, settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Чистая установка: слепка ещё нет, но окружение должно подняться не пустым."""
    fallback = tmp_path / "seed.json"
    fallback.write_text(json.dumps([{"title": "из git"}]), encoding="utf-8")
    monkeypatch.setattr(seeds, "get_object_bytes", lambda key, s: None)

    rows, source = seeds.load_seed_rows("_seed/x.json", fallback, settings)

    assert rows == [{"title": "из git"}]
    assert source == "файл seed.json"


def test_reports_when_there_is_no_seed_at_all(
    tmp_path: Path, settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Ни бакета, ни файла — сид должен сказать это словами, а не упасть."""
    monkeypatch.setattr(seeds, "get_object_bytes", lambda key, s: None)

    rows, source = seeds.load_seed_rows("_seed/x.json", tmp_path / "нет.json", settings)

    assert rows is None
    assert source == "нигде"
