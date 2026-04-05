import argparse
from pathlib import Path

from app.application.users.services import UserService
from app.core.config import settings
from app.infrastructure.db.models.user import UserOrm
from app.infrastructure.db.session import get_session_factory, init_db, reset_db_engine_cache
from app.infrastructure.json_store.users_repo import JsonUserRepository


DATA_DIR = Path("data")
USERS_FILE = DATA_DIR / "users.json"


def _apply_user(target: UserOrm, src) -> None:
    target.password_hash = src.password_hash
    target.role = src.role
    target.created_by = src.created_by
    target.created_at = src.created_at


def migrate(dry_run: bool) -> None:
    source_repo = JsonUserRepository(
        users_file_provider=lambda: USERS_FILE,
        data_dir_provider=lambda: DATA_DIR,
    )
    source_service = UserService(repository=source_repo)
    source_users = source_service.list_users()

    init_db()

    if dry_run:
        print(f"[dry-run] users in json: {len(source_users)}")
        print("[dry-run] no data changed")
        return

    inserted = 0
    updated = 0

    session_factory = get_session_factory()
    with session_factory() as session:
        for src in source_users:
            existing = session.get(UserOrm, src.username)
            if existing is None:
                created = UserOrm(username=src.username)
                _apply_user(created, src)
                session.add(created)
                inserted += 1
            else:
                _apply_user(existing, src)
                updated += 1

        session.commit()

    print(f"migrated users: inserted={inserted}, updated={updated}, total={len(source_users)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Migrate users from JSON storage to SQL database")
    parser.add_argument("--dry-run", action="store_true", help="Only report user counts")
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
