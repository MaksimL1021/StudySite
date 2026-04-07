from app.application.imports.dto import ImportValidationIssue, ImportReport, NormalizedImportRow
from app.application.tasks.commands import CreateTaskCommand
from app.application.tasks.services import TaskService
from app.infrastructure.storage.local_files import LocalFileStorage


class TaskImportApplier:
    def __init__(
        self,
        task_service: TaskService,
        file_storage: LocalFileStorage,
        created_by: str = "auto_import",
    ):
        self._task_service = task_service
        self._file_storage = file_storage
        self._created_by = created_by

    def apply(
        self,
        rows: list[NormalizedImportRow],
        issues: list[ImportValidationIssue],
        report: ImportReport,
    ) -> None:
        blocked_rows = {item.row_number for item in issues if item.level == "error"}

        for row in rows:
            if row.raw.row_number in blocked_rows:
                report.skipped_rows += 1
                continue

            image_filename = self._store_optional(row.image_path)
            file_a_filename = self._store_optional(row.file_a_path)
            file_b_filename = self._store_optional(row.file_b_path)

            self._task_service.create_task(
                CreateTaskCommand(
                    content_type=row.raw.content_type,
                    template_type=row.template_type,
                    number=row.raw.number,
                    text=row.text,
                    answer=row.answer_legacy,
                    image_filename=image_filename,
                    file_filename=file_a_filename,
                    file_b_filename=file_b_filename,
                    created_by=self._created_by,
                )
            )
            report.created_rows += 1

    def _store_optional(self, path):
        if path is None:
            return None
        return self._file_storage.store(path)
