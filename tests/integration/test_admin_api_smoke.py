from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core import auth, links_db, variants_db
from app.core.config import settings
from app.web.dependencies import services as service_dependencies


def test_admin_mutation_endpoints_smoke(tmp_path: Path) -> None:
    original_backend = settings.STORAGE_BACKEND
    original_auth_data_dir = auth.DATA_DIR
    original_auth_users_file = auth.USERS_FILE
    original_links_path = links_db.DB_PATH
    original_variants_path = variants_db.DB_PATH

    settings.STORAGE_BACKEND = "json"
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()

    auth.DATA_DIR = tmp_path / "data"
    auth.USERS_FILE = auth.DATA_DIR / "users.json"
    links_db.DB_PATH = str(tmp_path / "data" / "links.json")
    variants_db.DB_PATH = str(tmp_path / "data" / "variants.json")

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
        assert len(links_db.get_links()) == 1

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
        variants = variants_db.get_variants()
        assert variants["real"][0]["variants"][-1]["title"] == "Smoke variant"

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
        settings.STORAGE_BACKEND = original_backend
        service_dependencies._task_service_singleton.cache_clear()
        service_dependencies._link_service_singleton.cache_clear()
        service_dependencies._variant_service_singleton.cache_clear()
        auth.DATA_DIR = original_auth_data_dir
        auth.USERS_FILE = original_auth_users_file
        links_db.DB_PATH = original_links_path
        variants_db.DB_PATH = original_variants_path
