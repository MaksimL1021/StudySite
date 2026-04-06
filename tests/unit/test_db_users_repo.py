from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.repositories.users_repo import DbUserRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.repositories.users import UserData


def test_db_users_repo_crud(tmp_path: Path) -> None:
    db_file = tmp_path / "test_users.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbUserRepository()

        created = repo.create_user(
            UserData(
                username="student1",
                password_hash="hash1",
                name="Student One",
                role="user",
                created_by="admin",
                created_at="2026-04-04 00:00:00",
            )
        )
        assert created is not None

        fetched = repo.get_user("student1")
        assert fetched is not None
        assert fetched.role == "user"

        users = repo.list_users()
        assert len(users) == 1
        assert users[0].username == "student1"

        assert repo.delete_user("student1") is True
        assert repo.get_user("student1") is None
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()
