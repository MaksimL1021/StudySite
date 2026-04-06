import argparse
import json
from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.models.task import TaskOrm
from app.infrastructure.db.session import get_session_factory, init_db, reset_db_engine_cache
from app.repositories.tasks import TaskData


DATA_DIR = Path("data")
TASKS_FILE = DATA_DIR / "tasks.json"


def _load_tasks_from_json() -> list[TaskData]:
    if not TASKS_FILE.exists():
        return []

    try:
        raw_data = json.loads(TASKS_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []

    if not isinstance(raw_data, dict):
        return []

    tasks: list[TaskData] = []
    for raw_id, item in raw_data.items():
        if not isinstance(item, dict):
            continue

        tasks.append(
            TaskData(
                id=str(item.get("id") or raw_id),
                content_type=str(item.get("content_type", "")),
                template_type=str(item.get("template_type", "")),
                number=str(item.get("number", "")),
                problem_number=str(item.get("problem_number", "")),
                text=str(item.get("text", "")),
                answer=str(item.get("answer", "")),
                image_filename=item.get("image_filename"),
                file_filename=item.get("file_filename"),
                file_b_filename=item.get("file_b_filename"),
                created_at=str(item.get("created_at", "")),
                created_by=str(item.get("created_by", "")),
                mode=item.get("mode"),
                mode_version=item.get("mode_version"),
                collection_id=item.get("collection_id"),
                order_index=item.get("order_index"),
                prompt_type=item.get("prompt_type"),
                prompt_text=item.get("prompt_text"),
                answer_kind=item.get("answer_kind"),
                answer_payload=item.get("answer_payload"),
                updated_at=item.get("updated_at"),
            )
        )

    return tasks


def _apply_task(target: TaskOrm, src: TaskData) -> None:
    target.content_type = src.content_type
    target.template_type = src.template_type
    target.number = src.number
    target.problem_number = src.problem_number
    target.text = src.text
    target.answer = src.answer
    target.image_filename = src.image_filename
    target.file_filename = src.file_filename
    target.file_b_filename = src.file_b_filename
    target.created_at = src.created_at
    target.updated_at = src.updated_at
    target.created_by = src.created_by
    target.mode = src.mode
    target.mode_version = src.mode_version
    target.collection_id = src.collection_id
    target.order_index = src.order_index
    target.prompt_type = src.prompt_type
    target.prompt_text = src.prompt_text
    target.answer_kind = src.answer_kind
    target.answer_payload = src.answer_payload


def migrate(dry_run: bool) -> None:
    source_tasks = _load_tasks_from_json()

    init_db()

    if dry_run:
        print(f"[dry-run] tasks in json: {len(source_tasks)}")
        print("[dry-run] no data changed")
        return

    inserted = 0
    updated = 0

    session_factory = get_session_factory()
    with session_factory() as session:
        for src in source_tasks:
            existing = session.get(TaskOrm, src.id)
            if existing is None:
                created = TaskOrm(id=src.id)
                _apply_task(created, src)
                session.add(created)
                inserted += 1
            else:
                _apply_task(existing, src)
                updated += 1

        session.commit()

    print(f"migrated tasks: inserted={inserted}, updated={updated}, total={len(source_tasks)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Migrate tasks from JSON storage to SQL database")
    parser.add_argument("--dry-run", action="store_true", help="Only report task counts")
    parser.add_argument(
        "--database-url",
        default="",
        help="Optional SQLAlchemy DB URL override, e.g. sqlite:///data/studysite.db",
    )
    args = parser.parse_args()

    if args.database_url:
        settings.DATABASE_URL = args.database_url
        reset_db_engine_cache()

    migrate(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
