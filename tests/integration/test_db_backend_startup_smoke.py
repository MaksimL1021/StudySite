from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies


def test_db_backend_startup_smoke(tmp_path: Path) -> None:
    original_backend = settings.STORAGE_BACKEND
    original_database_url = settings.DATABASE_URL

    db_file = tmp_path / "startup_smoke.db"
    settings.STORAGE_BACKEND = "db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    service_dependencies._task_service_singleton.cache_clear()

    try:
        with TestClient(main.app) as client:
            login_page = client.get("/login")
            assert login_page.status_code == 200

            tasks_without_auth = client.get("/api/v1/tasks/", follow_redirects=False)
            assert tasks_without_auth.status_code == 303

        assert db_file.exists()
    finally:
        settings.STORAGE_BACKEND = original_backend
        settings.DATABASE_URL = original_database_url
        reset_db_engine_cache()
        service_dependencies._task_service_singleton.cache_clear()
