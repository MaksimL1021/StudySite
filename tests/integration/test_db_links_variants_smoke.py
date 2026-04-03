from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core.config import settings
from app.infrastructure.db.session import reset_db_engine_cache
from app.web.dependencies import services as service_dependencies


def test_db_backend_links_and_variants_smoke(tmp_path: Path) -> None:
    original_backend = settings.STORAGE_BACKEND
    original_database_url = settings.DATABASE_URL

    db_file = tmp_path / "db_links_variants_smoke.db"
    settings.STORAGE_BACKEND = "db"
    settings.DATABASE_URL = f"sqlite:///{db_file}"

    reset_db_engine_cache()
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()

    try:
        with TestClient(main.app) as client:
            login_resp = client.post(
                "/login",
                data={"username": "admin", "password": "admin"},
                follow_redirects=False,
            )
            assert login_resp.status_code == 302

            links_page = client.get("/links")
            assert links_page.status_code == 200

            variants_page = client.get("/variants")
            assert variants_page.status_code == 200

            create_link_resp = client.post(
                "/api/v1/links/",
                data={
                    "title": "DB smoke link",
                    "url": "https://db-link.example",
                    "link_type": "link",
                    "category": "Ссылки для подготовки к ЕГЭ",
                },
            )
            assert create_link_resp.status_code == 200

            create_variant_resp = client.post(
                "/api/v1/variants/",
                data={
                    "tab_type": "real",
                    "group_idx": 0,
                    "title": "DB smoke variant",
                    "url": "https://db-variant.example",
                    "author_idx": -1,
                },
            )
            assert create_variant_resp.status_code == 200

            links_page_after = client.get("/links")
            assert "DB smoke link" in links_page_after.text

            variants_page_after = client.get("/variants")
            assert "DB smoke variant" in variants_page_after.text
    finally:
        settings.STORAGE_BACKEND = original_backend
        settings.DATABASE_URL = original_database_url

        reset_db_engine_cache()
        service_dependencies._task_service_singleton.cache_clear()
        service_dependencies._link_service_singleton.cache_clear()
        service_dependencies._variant_service_singleton.cache_clear()
