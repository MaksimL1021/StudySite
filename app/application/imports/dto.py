from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class ImportValidationIssue:
    row_number: int
    field: str
    message: str
    level: str = "error"


@dataclass
class RawImportRow:
    source_folder: Path
    source_file: Path
    row_number: int
    number: str
    content_type: str
    raw_template_type: str | None
    text: str
    image_name: str
    file_a_name: str
    file_b_name: str
    raw_answer: str


@dataclass
class NormalizedImportRow:
    raw: RawImportRow
    template_type: str
    text: str
    image_path: Path | None
    file_a_path: Path | None
    file_b_path: Path | None
    answer_legacy: str
    answer_kind: str
    answer_payload: dict


@dataclass
class PreviewAction:
    row_number: int
    action: str
    content_type: str
    number: str
    template_type: str
    issues: list[ImportValidationIssue] = field(default_factory=list)


@dataclass
class ImportReport:
    source_folder: str
    total_rows: int = 0
    valid_rows: int = 0
    created_rows: int = 0
    skipped_rows: int = 0
    errors: list[ImportValidationIssue] = field(default_factory=list)
    actions: list[PreviewAction] = field(default_factory=list)

    @property
    def has_errors(self) -> bool:
        return any(item.level == "error" for item in self.errors)
