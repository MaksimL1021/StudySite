from pathlib import Path
from app.application.imports.dto import (
    ImportValidationIssue, RawImportRow, NormalizedImportRow,
    PreviewAction, ImportReport
)

def test_import_validation_issue_defaults():
    issue = ImportValidationIssue(row_number=1, field="id", message="bad")
    assert issue.level == "error"

def test_import_report_has_errors():
    report = ImportReport(source_folder="folder")
    assert not report.has_errors
    
    report.errors.append(ImportValidationIssue(row_number=1, field="a", message="b", level="warning"))
    assert not report.has_errors
    
    report.errors.append(ImportValidationIssue(row_number=2, field="a", message="b", level="error"))
    assert report.has_errors
