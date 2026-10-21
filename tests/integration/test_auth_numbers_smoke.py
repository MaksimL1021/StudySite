from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies


def test_login_and_numbers_page_smoke(tmp_path: Path) -> None:
    original_database_url = settings.DATABASE_URL

    db_file = tmp_path / "auth_numbers_smoke.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()

    try:
        client = TestClient(main.app)

        home_redirect = client.get("/", follow_redirects=False)
        assert home_redirect.status_code == 302
        assert home_redirect.headers["location"] == "/login"

        login_page = client.get("/login")
        assert login_page.status_code == 200

        login_resp = client.post(
            "/login",
            data={"username": "admin", "password": "admin"},
            follow_redirects=False,
        )
        assert login_resp.status_code == 302
        assert login_resp.headers["location"] == "/"

        numbers_page = client.get("/numbers")
        assert numbers_page.status_code == 200
        assert "19-21" in numbers_page.text
    finally:
        settings.DATABASE_URL = original_database_url

        reset_db_engine_cache()
        service_dependencies._task_service_singleton.cache_clear()
        service_dependencies._link_service_singleton.cache_clear()
        service_dependencies._variant_service_singleton.cache_clear()
