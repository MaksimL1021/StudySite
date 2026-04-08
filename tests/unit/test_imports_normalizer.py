import pytest
from pathlib import Path
from app.imports.task_import.normalizer import TaskImportNormalizer
from app.application.imports.dto import RawImportRow


@pytest.fixture
def normalizer():
    return TaskImportNormalizer()


def _dummy_row(content_type="kr", number="1", raw_answer="42"):
    return RawImportRow(
        source_folder=Path("/tmp/folder"),
        source_file=Path("/tmp/file"),
        row_number=2,
        number=number,
        content_type=content_type,
        raw_template_type=None,
        text=" Hello ",
        image_name="",
        file_a_name="",
        file_b_name="",
        raw_answer=raw_answer,
    )


def test_resolve_template_explicit(normalizer):
    row = _dummy_row()
    row.raw_template_type = "custom"
    assert normalizer._resolve_template(row) == "custom"


def test_resolve_template_dz(normalizer):
    row = _dummy_row(content_type="dz", number="3")
    assert normalizer._resolve_template(row) == "2"

    row = _dummy_row(content_type="dz", number="999")
    assert normalizer._resolve_template(row) == "1"


def test_resolve_template_dz_25_from_cells_before_semicolon(normalizer):
    row = _dummy_row(content_type="dz", number="25", raw_answer="10 20 30; 40 50 60")
    assert normalizer._resolve_template(row) == "5.3"


def test_resolve_template_dz_25_from_first_line_without_semicolon(normalizer):
    row = _dummy_row(content_type="dz", number="25", raw_answer="10 20 30")
    assert normalizer._resolve_template(row) == "5.3"


def test_resolve_template_dz_25_fallback_when_answer_empty(normalizer):
    row = _dummy_row(content_type="dz", number="25", raw_answer="")
    assert normalizer._resolve_template(row) == "5.1"


def test_resolve_template_kr(normalizer):
    row = _dummy_row(content_type="kr", number="3")
    assert normalizer._resolve_template(row) == "2"

    row = _dummy_row(content_type="kr", number="999")
    assert normalizer._resolve_template(row) == "1"


def test_find_file_none(normalizer):
    assert normalizer._find_file(Path("/p"), "") is None
    assert normalizer._find_file(Path("/p"), None) is None


def test_find_file_direct(normalizer, tmp_path):
    f = tmp_path / "img.png"
    f.touch()
    res = normalizer._find_file(tmp_path, "img.png")
    assert res == f


def test_find_file_nested(normalizer, tmp_path):
    sub = tmp_path / "sub"
    sub.mkdir()
    f = sub / "img.png"
    f.touch()

    res = normalizer._find_file(tmp_path, "img.png")
    assert res == f


def test_find_file_missing(normalizer, tmp_path):
    assert normalizer._find_file(tmp_path, "nope.png") is None


def test_normalize_rows(normalizer, tmp_path):
    row = _dummy_row(content_type="kr", number="3")
    row.source_folder = tmp_path

    f1 = tmp_path / "1.txt"
    f1.touch()
    row.file_a_name = "1.txt"

    res = normalizer.normalize_rows([row])

    assert len(res) == 1
    item = res[0]
    assert item.template_type == "2"  # From MAP_KR "3" -> "2"
    assert item.text == "Hello"
    assert item.file_a_path == f1
    assert item.file_b_path is None
    assert item.answer_legacy == "42"
