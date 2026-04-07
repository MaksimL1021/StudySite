import argparse
from pathlib import Path

from app.application.imports.services import TaskImportPipelineService
from app.imports.task_import.report import report_to_json, report_to_text
from app.web.dependencies.services import get_task_service

BASE_DIR = Path(__file__).parent
UPLOADS_DIR = BASE_DIR / "app" / "static" / "uploads"


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Task import pipeline: parse -> normalize -> validate -> preview -> apply"
    )
    parser.add_argument(
        "folder", help="Path to folder <number>_<content_type> with xlsx/csv source"
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Apply changes (default is preview only)",
    )
    parser.add_argument(
        "--format",
        choices=["text", "json"],
        default="text",
        help="Output report format",
    )
    parser.add_argument(
        "--created-by",
        default="auto_import",
        help="Author marker for created tasks",
    )
    return parser.parse_args()


def main() -> int:
    args = _parse_args()

    pipeline = TaskImportPipelineService(
        task_service=get_task_service(),
        uploads_dir=UPLOADS_DIR,
        created_by=args.created_by,
    )

    report = pipeline.run(folder_path=args.folder, apply_changes=args.apply)

    if args.format == "json":
        print(report_to_json(report))
    else:
        print(report_to_text(report))

    # Preview mode always returns 0. Apply mode returns non-zero if there are validation errors.
    if args.apply and report.has_errors:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
