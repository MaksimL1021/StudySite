import csv
from pathlib import Path

from app.application.imports.services import TaskImportPipelineService
from app.application.tasks.services import TaskService
from app.core.config import settings
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache


def _write_csv(path: Path, rows: list[dict]) -> None:
    headers = list(rows[0].keys())
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=headers)
        writer.writeheader()
        writer.writerows(rows)


def test_pipeline_preview_and_apply_with_text_condition(tmp_path: Path) -> None:
    folder = tmp_path / "1_dz"
    folder.mkdir(parents=True)
    _write_csv(
        folder / "source.csv",
        [
            {
                "текст": "Какой ответ?",
                "ответ": "57",
                "картинка": "",
                "файл а": "",
                "файл б": "",
            }
        ],
    )

    previous_url = settings.DATABASE_URL
    db_file = tmp_path / "import_pipeline_1.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        service = TaskService(repository=DbTaskRepository())
        pipeline = TaskImportPipelineService(
            task_service=service,
            uploads_dir=tmp_path / "uploads",
            created_by="test_import",
        )

        preview_report = pipeline.run(str(folder), apply_changes=False)
        assert preview_report.total_rows == 1
        assert preview_report.valid_rows == 1
        assert preview_report.created_rows == 0

        apply_report = pipeline.run(str(folder), apply_changes=True)
        assert apply_report.created_rows == 1
        assert not apply_report.errors

        tasks = service.list_tasks()
        assert len(tasks) == 1
        assert tasks[0].answer_kind == "single"
        assert tasks[0].answer_payload["value"] == "57"
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_pipeline_blocks_invalid_template_requirements(tmp_path: Path) -> None:
    folder = tmp_path / "27_dz"
    folder.mkdir(parents=True)
    _write_csv(
        folder / "source.csv",
        [
            {
                "текст": "Задача 27",
                "ответ": "A\nB\nC\nD",
                "картинка": "",
                "файл а": "",
                "файл б": "",
            }
        ],
    )

    previous_url = settings.DATABASE_URL
    db_file = tmp_path / "import_pipeline_2.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    service = TaskService(repository=DbTaskRepository())
    pipeline = TaskImportPipelineService(
        task_service=service,
        uploads_dir=tmp_path / "uploads",
        created_by="test_import",
    )

    try:
        report = pipeline.run(str(folder), apply_changes=False)
        assert report.total_rows == 1
        assert report.valid_rows == 0
        assert len(report.errors) >= 2
        assert any(item.field == "файл а" for item in report.errors)
        assert any(item.field == "файл б" for item in report.errors)
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()
