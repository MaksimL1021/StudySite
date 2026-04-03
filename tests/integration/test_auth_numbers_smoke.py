from pathlib import Path

from fastapi.testclient import TestClient

import main
from app.core import auth


def test_login_and_numbers_page_smoke(tmp_path: Path) -> None:
    original_data_dir = auth.DATA_DIR
    original_users_file = auth.USERS_FILE

    auth.DATA_DIR = tmp_path / "data"
    auth.USERS_FILE = auth.DATA_DIR / "users.json"

    try:
        client = TestClient(main.app)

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
        auth.DATA_DIR = original_data_dir
        auth.USERS_FILE = original_users_file
