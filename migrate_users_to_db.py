import argparse
import json
from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.models.user import UserOrm
from app.infrastructure.db.session import get_session_factory, init_db, reset_db_engine_cache
from app.repositories.users import UserData


DATA_DIR = Path("data")
USERS_FILE = DATA_DIR / "users.json"


def _apply_user(target: UserOrm, src: UserData) -> None:
    target.password_hash = src.password_hash
    target.name = src.name
    target.role = src.role
    target.created_by = src.created_by
    target.created_at = src.created_at


def _load_users_from_json() -> list[UserData]:
    if not USERS_FILE.exists():
        return []

    try:
        raw_data = json.loads(USERS_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []

    if not isinstance(raw_data, dict):
        return []

    users: list[UserData] = []
    for username, item in raw_data.items():
        if not isinstance(item, dict):
            continue

        users.append(
            UserData(
                username=str(item.get("username") or username),
                password_hash=str(item.get("password_hash", "")),
                name=str(item.get("name", "")),
                role=str(item.get("role", "user")),
                created_by=str(item.get("created_by", "")),
                created_at=str(item.get("created_at", "")),
            )
        )

    return users


def migrate(dry_run: bool) -> None:
    source_users = _load_users_from_json()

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
