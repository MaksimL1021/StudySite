from pathlib import Path

from app.application.imports.dto import ImportReport
from app.application.tasks.services import TaskService
from app.imports.task_import.apply import TaskImportApplier
from app.imports.task_import.normalizer import TaskImportNormalizer
from app.imports.task_import.parser import TaskImportParser
from app.imports.task_import.preview import TaskImportPreviewBuilder
from app.imports.task_import.validator import TaskImportValidator
from app.infrastructure.storage.local_files import LocalFileStorage


class TaskImportPipelineService:
    def __init__(
        self,
        task_service: TaskService,
        uploads_dir: Path,
        created_by: str = "auto_import",
    ):
        self._parser = TaskImportParser()
        self._normalizer = TaskImportNormalizer()
        self._validator = TaskImportValidator()
        self._preview_builder = TaskImportPreviewBuilder()
        self._applier = TaskImportApplier(
            task_service=task_service,
            file_storage=LocalFileStorage(uploads_dir=uploads_dir),
            created_by=created_by,
        )

    def run(self, folder_path: str, apply_changes: bool = False) -> ImportReport:
        raw_rows = self._parser.parse_folder(folder_path)
        normalized_rows = self._normalizer.normalize_rows(raw_rows)
        issues = self._validator.validate(normalized_rows)
        actions = self._preview_builder.build(normalized_rows, issues)

        report = ImportReport(
            source_folder=str(Path(folder_path).resolve()),
            total_rows=len(normalized_rows),
            valid_rows=sum(1 for action in actions if action.action == "create_task"),
            actions=actions,
            errors=issues,
        )

        if apply_changes:
            self._applier.apply(normalized_rows, issues, report)
        else:
            report.skipped_rows = report.total_rows

        return report
