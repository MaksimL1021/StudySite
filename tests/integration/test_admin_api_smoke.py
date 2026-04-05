from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies


def test_admin_mutation_endpoints_smoke(tmp_path: Path) -> None:
    original_database_url = settings.DATABASE_URL

    db_file = tmp_path / "admin_api_smoke.db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()

    try:
        client = TestClient(main.app)

        forbidden_no_auth = client.post(
            "/api/v1/links/",
            data={"title": "x", "url": "https://example.com"},
            follow_redirects=False,
        )
        assert forbidden_no_auth.status_code == 303

        login_resp = client.post(
            "/login",
            data={"username": "admin", "password": "admin"},
            follow_redirects=False,
        )
        assert login_resp.status_code == 302

        create_link_resp = client.post(
            "/api/v1/links/",
            data={
                "title": "Test link",
                "url": "https://example.com",
                "link_type": "link",
                "category": "Ссылки для подготовки к ЕГЭ",
            },
        )
        assert create_link_resp.status_code == 200
        assert create_link_resp.json()["status"] == "ok"

        links_page = client.get("/links")
        assert links_page.status_code == 200
        assert "Test link" in links_page.text

        create_variant_resp = client.post(
            "/api/v1/variants/",
            data={
                "tab_type": "real",
                "group_idx": 0,
                "title": "Smoke variant",
                "url": "https://example.com/v",
                "author_idx": -1,
            },
        )
        assert create_variant_resp.status_code == 200
        assert create_variant_resp.json()["status"] == "ok"

        variants_page = client.get("/variants")
        assert variants_page.status_code == 200
        assert "Smoke variant" in variants_page.text

        bad_import_folder_resp = client.post(
            "/api/v1/imports/tasks",
            json={
                "folder": str(tmp_path),
                "apply": False,
            },
        )
        assert bad_import_folder_resp.status_code == 400
        assert "outside allowed roots" in bad_import_folder_resp.json()["detail"]
    finally:
        settings.DATABASE_URL = original_database_url

        reset_db_engine_cache()
        service_dependencies._task_service_singleton.cache_clear()
        service_dependencies._link_service_singleton.cache_clear()
        service_dependencies._variant_service_singleton.cache_clear()
