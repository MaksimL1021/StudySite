import argparse

from app.core.config import settings
from app.infrastructure.db.models.task import TaskOrm
from app.infrastructure.db.session import get_session_factory, init_db, reset_db_engine_cache
from app.infrastructure.json_store.tasks_repo import JsonTaskRepository


def _apply_task(target: TaskOrm, src) -> None:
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
    source_repo = JsonTaskRepository()
    source_tasks = source_repo.list_tasks()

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
