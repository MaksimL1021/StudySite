from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies


def test_db_auth_users_parity_smoke(tmp_path: Path) -> None:
    original_backend = settings.STORAGE_BACKEND
    original_database_url = settings.DATABASE_URL

    db_file = tmp_path / "db_auth_users_smoke.db"
    settings.STORAGE_BACKEND = "db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()

    try:
        with TestClient(main.app) as client:
            login_admin = client.post(
                "/login",
                data={"username": "admin", "password": "admin"},
                follow_redirects=False,
            )
            assert login_admin.status_code == 302

            list_users_resp = client.get("/api/v1/users/")
            assert list_users_resp.status_code == 200
            assert any(item["username"] == "admin" for item in list_users_resp.json())

            create_user_resp = client.post(
                "/api/v1/users/",
                json={"username": "student_db", "password": "secret", "role": "user"},
            )
            assert create_user_resp.status_code == 200

            client.get("/logout")

            login_student = client.post(
                "/login",
                data={"username": "student_db", "password": "secret"},
                follow_redirects=False,
            )
            assert login_student.status_code == 302

            forbidden_for_student = client.get("/api/v1/users/")
            assert forbidden_for_student.status_code == 403

            # Switch back to admin and delete created user.
            login_admin_again = client.post(
                "/login",
                data={"username": "admin", "password": "admin"},
                follow_redirects=False,
            )
            assert login_admin_again.status_code == 302

            delete_resp = client.delete("/api/v1/users/student_db")
            assert delete_resp.status_code == 200
            assert delete_resp.json()["ok"] is True
    finally:
        settings.STORAGE_BACKEND = original_backend
        settings.DATABASE_URL = original_database_url

        reset_db_engine_cache()
        service_dependencies._task_service_singleton.cache_clear()
        service_dependencies._link_service_singleton.cache_clear()
        service_dependencies._variant_service_singleton.cache_clear()
