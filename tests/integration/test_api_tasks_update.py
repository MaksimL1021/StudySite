from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main
from app.api.v1.endpoints import tasks as tasks_endpoint
from app.application.tasks.services import TaskService
from app.core.config import settings
from app.infrastructure.db.models.task import TaskOrm
from app.infrastructure.db.session import get_session_factory, reset_db_engine_cache
from app.web.dependencies import services as service_dependencies

_UNSET = object()


def _clear_service_caches() -> None:
    service_dependencies._task_service_singleton.cache_clear()
    service_dependencies._link_service_singleton.cache_clear()
    service_dependencies._variant_service_singleton.cache_clear()


def _login_admin(client: TestClient) -> None:
    login_resp = client.post(
        "/login",
        data={"username": "admin", "password": "admin"},
        follow_redirects=False,
    )
    assert login_resp.status_code == 302


def _create_task(
    client: TestClient,
    *,
    template_type: str,
    text: str = "",
    image_bytes: bytes | None = None,
    attached_file_bytes: bytes | None = None,
    attached_file_b_bytes: bytes | None = None,
) -> dict:
    data = {
        "content_type": "dz",
        "template_type": template_type,
        "number": "1",
        "problem_number": "1",
        "text": text,
        "answer": "42",
    }

    files = {}
    if image_bytes is not None:
        files["image"] = ("condition.png", image_bytes, "image/png")
    if attached_file_bytes is not None:
        files["attached_file"] = ("a.txt", attached_file_bytes, "text/plain")
    if attached_file_b_bytes is not None:
        files["attached_file_b"] = ("b.txt", attached_file_b_bytes, "text/plain")

    request_kwargs = {"data": data}
    if files:
        request_kwargs["files"] = files

    create_resp = client.post("/api/v1/tasks/", **request_kwargs)
    assert create_resp.status_code == 200, create_resp.text
    return create_resp.json()


def _set_task_upload_fields(
    task_id: str,
    *,
    image_filename: str | None | object = _UNSET,
    file_filename: str | None | object = _UNSET,
    file_b_filename: str | None | object = _UNSET,
) -> None:
    session_factory = get_session_factory()
    with session_factory() as session:
        row = session.get(TaskOrm, task_id)
        assert row is not None

        if image_filename is not _UNSET:
            row.image_filename = image_filename
        if file_filename is not _UNSET:
            row.file_filename = file_filename
        if file_b_filename is not _UNSET:
            row.file_b_filename = file_b_filename

        session.add(row)
        session.commit()


@pytest.fixture
def client_and_uploads(tmp_path: Path):
    original_database_url = settings.DATABASE_URL
    original_upload_dir = tasks_endpoint.UPLOAD_DIR

    db_file = tmp_path / "tasks_update.db"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    tasks_endpoint.UPLOAD_DIR = uploads_dir

    reset_db_engine_cache()
    _clear_service_caches()

    try:
        with TestClient(main.app) as client:
            _login_admin(client)
            yield client, uploads_dir
    finally:
        settings.DATABASE_URL = original_database_url
        tasks_endpoint.UPLOAD_DIR = original_upload_dir

        reset_db_engine_cache()
        _clear_service_caches()


def test_update_task_switch_text_to_image_requires_upload_without_existing_image(
    client_and_uploads,
) -> None:
    client, uploads_dir = client_and_uploads
    created = _create_task(client, template_type="1", text="Условие текстом")

    missing_image_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "image", "answer": "42"},
    )
    assert missing_image_resp.status_code == 400
    assert missing_image_resp.json()["detail"] == "Для режима с фотографией загрузите изображение."

    switch_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "image", "answer": "42"},
        files={"image": ("new-condition.png", b"image-bytes", "image/png")},
    )
    assert switch_resp.status_code == 200

    payload = switch_resp.json()
    assert payload["text"] == ""
    assert payload["image_filename"]
    assert (uploads_dir / payload["image_filename"]).exists()


def test_get_task_by_id_endpoint_returns_single_task_and_404(client_and_uploads) -> None:
    client, _ = client_and_uploads
    created = _create_task(client, template_type="1", text="Условие текстом")

    get_resp = client.get(f"/api/v1/tasks/{created['id']}")
    assert get_resp.status_code == 200

    payload = get_resp.json()
    assert payload["id"] == created["id"]
    assert payload["template_type"] == "1"
    assert payload["text"] == "Условие текстом"

    missing_resp = client.get("/api/v1/tasks/not-existing-id")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["detail"] == "Задача не найдена"


def test_update_task_switch_image_to_text_clears_and_removes_old_image(client_and_uploads) -> None:
    client, uploads_dir = client_and_uploads
    created = _create_task(client, template_type="1", image_bytes=b"old-image")

    old_image_name = created["image_filename"]
    assert old_image_name is not None
    assert (uploads_dir / old_image_name).exists()

    keep_image_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "image", "answer": "42"},
    )
    assert keep_image_resp.status_code == 200
    assert keep_image_resp.json()["image_filename"] == old_image_name
    assert (uploads_dir / old_image_name).exists()

    switch_to_text_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "text", "text": "Новое текстовое условие", "answer": "42"},
    )
    assert switch_to_text_resp.status_code == 200

    payload = switch_to_text_resp.json()
    assert payload["text"] == "Новое текстовое условие"
    assert payload["image_filename"] is None
    assert not (uploads_dir / old_image_name).exists()


@pytest.mark.parametrize(
    ("template_type", "missing_field", "expected_detail"),
    [
        (
            "2",
            "file_filename",
            "Для данного шаблона обязательно прикрепление файла.",
        ),
        (
            "7",
            "file_b_filename",
            "Для 27 задания (шаблон 7) обязательны Файл А и Файл Б.",
        ),
    ],
)
def test_update_task_enforces_template_file_requirements(
    client_and_uploads,
    template_type: str,
    missing_field: str,
    expected_detail: str,
) -> None:
    client, _ = client_and_uploads

    if template_type == "2":
        created = _create_task(
            client,
            template_type=template_type,
            text="Текст",
            attached_file_bytes=b"required-file",
        )
    else:
        created = _create_task(
            client,
            template_type=template_type,
            text="Текст",
            attached_file_bytes=b"required-file-a",
            attached_file_b_bytes=b"required-file-b",
        )

    if missing_field == "file_filename":
        _set_task_upload_fields(created["id"], file_filename=None)
    else:
        _set_task_upload_fields(created["id"], file_b_filename=None)

    update_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "text", "text": "Обновленный текст", "answer": "42"},
    )
    assert update_resp.status_code == 400
    assert update_resp.json()["detail"] == expected_detail


def test_update_task_replaces_uploads_and_removes_previous_files(client_and_uploads) -> None:
    client, uploads_dir = client_and_uploads
    created = _create_task(
        client,
        template_type="7",
        image_bytes=b"old-image",
        attached_file_bytes=b"old-file-a",
        attached_file_b_bytes=b"old-file-b",
    )

    old_image_name = created["image_filename"]
    old_file_name = created["file_filename"]
    old_file_b_name = created["file_b_filename"]

    assert old_image_name is not None
    assert old_file_name is not None
    assert old_file_b_name is not None

    assert (uploads_dir / old_image_name).exists()
    assert (uploads_dir / old_file_name).exists()
    assert (uploads_dir / old_file_b_name).exists()

    replace_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "image", "answer": "a1 a2; b1 b2"},
        files={
            "image": ("new-image.png", b"new-image", "image/png"),
            "attached_file": ("new-a.txt", b"new-file-a", "text/plain"),
            "attached_file_b": ("new-b.txt", b"new-file-b", "text/plain"),
        },
    )
    assert replace_resp.status_code == 200

    payload = replace_resp.json()
    assert payload["image_filename"] is not None
    assert payload["file_filename"] is not None
    assert payload["file_b_filename"] is not None
    assert payload["image_filename"] != old_image_name
    assert payload["file_filename"] != old_file_name
    assert payload["file_b_filename"] != old_file_b_name

    assert (uploads_dir / payload["image_filename"]).exists()
    assert (uploads_dir / payload["file_filename"]).exists()
    assert (uploads_dir / payload["file_b_filename"]).exists()

    assert not (uploads_dir / old_image_name).exists()
    assert not (uploads_dir / old_file_name).exists()
    assert not (uploads_dir / old_file_b_name).exists()


def test_update_task_cleans_new_uploads_on_answer_validation_error(
    client_and_uploads,
    monkeypatch,
) -> None:
    client, uploads_dir = client_and_uploads
    created = _create_task(client, template_type="1", image_bytes=b"old-image")

    files_before = {path.name for path in uploads_dir.iterdir()}
    assert created["image_filename"] in files_before

    def _raise_value_error(self, task_id: str, command):
        raise ValueError("Некорректный формат ответа")

    monkeypatch.setattr(TaskService, "update_task", _raise_value_error)

    update_resp = client.put(
        f"/api/v1/tasks/{created['id']}",
        data={"condition_type": "image", "answer": "42"},
        files={
            "image": ("new-image.png", b"new-image", "image/png"),
            "attached_file": ("new-a.txt", b"new-file-a", "text/plain"),
            "attached_file_b": ("new-b.txt", b"new-file-b", "text/plain"),
        },
    )
    assert update_resp.status_code == 400
    assert update_resp.json()["detail"] == "Некорректный формат ответа"

    files_after = {path.name for path in uploads_dir.iterdir()}
    assert files_after == files_before


def test_update_task_cleans_new_uploads_on_unexpected_service_error(
    client_and_uploads,
    monkeypatch,
) -> None:
    client, uploads_dir = client_and_uploads
    created = _create_task(client, template_type="1", image_bytes=b"old-image")

    files_before = {path.name for path in uploads_dir.iterdir()}
    assert created["image_filename"] in files_before

    def _raise_runtime_error(self, task_id: str, command):
        raise RuntimeError("unexpected failure")

    monkeypatch.setattr(TaskService, "update_task", _raise_runtime_error)

    with pytest.raises(RuntimeError, match="unexpected failure"):
        client.put(
            f"/api/v1/tasks/{created['id']}",
            data={"condition_type": "image", "answer": "42"},
            files={
                "image": ("new-image.png", b"new-image", "image/png"),
                "attached_file": ("new-a.txt", b"new-file-a", "text/plain"),
                "attached_file_b": ("new-b.txt", b"new-file-b", "text/plain"),
            },
        )

    files_after = {path.name for path in uploads_dir.iterdir()}
    assert files_after == files_before
