import json
from app.application.imports.dto import ImportReport, ImportValidationIssue
from app.imports.task_import.report import report_to_dict, report_to_json, report_to_text

def test_report_to_dict():
    report = ImportReport(
        source_folder="folder",
        total_rows=10,
        valid_rows=8,
        created_rows=8,
        skipped_rows=2,
        errors=[ImportValidationIssue(row_number=1, field="id", message="bad format")]
    )
    res = report_to_dict(report)
    assert res["source_folder"] == "folder"
    assert res["errors"][0]["message"] == "bad format"

def test_report_to_json():
    report = ImportReport(
        source_folder="f2",
        total_rows=5,
        valid_rows=5,
        created_rows=5,
        skipped_rows=0,
        errors=[]
    )
    val = report_to_json(report)
    parsed = json.loads(val)
    assert parsed["source_folder"] == "f2"
    assert "errors" in parsed

def test_report_to_text():
    # Less than 50 errors
    errors = [ImportValidationIssue(row_number=i, field="f", message="m") for i in range(1, 3)]
    report = ImportReport(
        source_folder="x",
        total_rows=2,
        valid_rows=0,
        created_rows=0,
        skipped_rows=2,
        errors=errors
    )
    text = report_to_text(report)
    assert "Source: x" in text
    assert "Rows: total=2, valid=0, created=0, skipped=2" in text
    assert "Errors: 2" in text
    assert "- row 1 [f] m" in text

def test_report_to_text_more_than_50():
    # More than 50 errors
    errors = [ImportValidationIssue(row_number=i, field="f", message="m") for i in range(1, 55)]
    report = ImportReport(
        source_folder="y",
        total_rows=100,
        valid_rows=0,
        created_rows=0,
        skipped_rows=100,
        errors=errors
    )
    text = report_to_text(report)
    assert "Errors: 54" in text
    assert "... and 4 more" in text
