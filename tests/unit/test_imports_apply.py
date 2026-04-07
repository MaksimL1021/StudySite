import pytest
from unittest.mock import MagicMock
from app.imports.task_import.apply import TaskImportApplier
from app.application.imports.dto import (
    NormalizedImportRow,
    ImportValidationIssue,
    ImportReport,
    RawImportRow,
)
from pathlib import Path


@pytest.fixture
def mock_task_service():
    return MagicMock()


@pytest.fixture
def mock_storage():
    storage = MagicMock()
    storage.store.return_value = "saved.txt"
    return storage


@pytest.fixture
def applier(mock_task_service, mock_storage):
    return TaskImportApplier(
        task_service=mock_task_service, file_storage=mock_storage, created_by="tester"
    )


def test_store_optional(applier, mock_storage):
    assert applier._store_optional(None) is None
    assert applier._store_optional(Path("test.png")) == "saved.txt"
    mock_storage.store.assert_called_with(Path("test.png"))


def test_apply_success(applier, mock_task_service, mock_storage):
    report = ImportReport(source_folder="test")
    raw = RawImportRow(
        source_folder=Path("f"),
        source_file=Path("f/s"),
        row_number=1,
        number="1",
        content_type="kr",
        raw_template_type="single",
        text="t",
        image_name="",
        file_a_name="",
        file_b_name="",
        raw_answer="ans",
    )
    row = NormalizedImportRow(
        raw=raw,
        template_type="single",
        text="t",
        image_path=Path("img.png"),
        file_a_path=None,
        file_b_path=None,
        answer_legacy="ans",
        answer_kind="single",
        answer_payload={},
    )

    applier.apply([row], [], report)

    assert report.created_rows == 1
    assert report.skipped_rows == 0
    mock_storage.store.assert_called_once_with(Path("img.png"))
    mock_task_service.create_task.assert_called_once()
    cmd = mock_task_service.create_task.call_args[0][0]
    assert cmd.image_filename == "saved.txt"
    assert cmd.created_by == "tester"


def test_apply_skipped(applier, mock_task_service, mock_storage):
    report = ImportReport(source_folder="test")
    raw = RawImportRow(
        source_folder=Path("f"),
        source_file=Path("f/s"),
        row_number=2,
        number="1",
        content_type="kr",
        raw_template_type=None,
        text="",
        image_name="",
        file_a_name="",
        file_b_name="",
        raw_answer="",
    )
    row = NormalizedImportRow(
        raw=raw,
        template_type="single",
        text="t",
        image_path=None,
        file_a_path=None,
        file_b_path=None,
        answer_legacy="ans",
        answer_kind="single",
        answer_payload={},
    )
    issues = [ImportValidationIssue(row_number=2, field="text", message="err", level="error")]

    applier.apply([row], issues, report)

    assert report.created_rows == 0
    assert report.skipped_rows == 1
    mock_storage.store.assert_not_called()
    mock_task_service.create_task.assert_not_called()
