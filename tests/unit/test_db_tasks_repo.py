from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.repositories.tasks import TaskData


def _task_data(
    number: str,
    problem_number: str,
    answer: str,
    created_by: str = "test",
    content_type: str = "dz",
) -> TaskData:
    mode = "kr" if content_type.startswith("kr") else "dz"
    return TaskData(
        id="",
        content_type=content_type,
        template_type="1",
        number=number,
        problem_number=problem_number,
        text="sample",
        answer=answer,
        image_filename=None,
        file_filename=None,
        file_b_filename=None,
        created_at="2026-04-03 00:00:00",
        created_by=created_by,
        mode=mode,
        mode_version=1,
        collection_id=f"{number}:{mode}:1",
        order_index=int(problem_number),
        prompt_type="text",
        prompt_text="sample",
        answer_kind="single",
        answer_payload={"kind": "single", "value": answer},
        updated_at="2026-04-03 00:00:00",
    )


def test_db_repo_crud_and_reorder(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbTaskRepository(uploads_dir=tmp_path / "uploads")

        t1 = repo.create_task(_task_data(number="1", problem_number="1", answer="57"))
        t2 = repo.create_task(_task_data(number="1", problem_number="2", answer="58"))

        assert t1.id
        assert t2.id
        assert len(repo.get_tasks_by_number("1", "dz")) == 2

        updated = repo.update_task(
            t1.id, {"answer": "157", "answer_payload": {"kind": "single", "value": "157"}}
        )
        assert updated is not None
        assert updated.answer == "157"

        repo.reorder_tasks([t2.id, t1.id])
        reordered = repo.get_tasks_by_number("1", "dz")
        assert reordered[0].id == t2.id
        assert reordered[0].problem_number == "1"
        assert reordered[1].id == t1.id
        assert reordered[1].problem_number == "2"

        assert repo.delete_task(t2.id) is True
        remaining = repo.get_tasks_by_number("1", "dz")
        assert len(remaining) == 1
        assert remaining[0].id == t1.id
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_repo_content_type_fallback_dz_and_dz1(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks_fallback.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbTaskRepository(uploads_dir=tmp_path / "uploads")

        task = _task_data(number="24", problem_number="1", answer="42")
        task.content_type = "dz1"
        task.mode = "dz"
        task.collection_id = "24:dz:1"
        created = repo.create_task(task)

        by_base = repo.get_tasks_by_number("24", "dz")
        by_v1 = repo.get_tasks_by_number("24", "dz1")

        assert len(by_base) == 1
        assert len(by_v1) == 1
        assert by_base[0].id == created.id
        assert by_v1[0].id == created.id
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_repo_reorder_partial_ids_keeps_group_consistent(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks_reorder_partial.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbTaskRepository(uploads_dir=tmp_path / "uploads")

        t1 = repo.create_task(_task_data(number="1", problem_number="1", answer="a1"))
        t2 = repo.create_task(_task_data(number="1", problem_number="2", answer="a2"))
        t3 = repo.create_task(_task_data(number="1", problem_number="3", answer="a3"))

        ok = repo.reorder_tasks([t3.id, t1.id])
        assert ok is True

        reordered = repo.get_tasks_by_number("1", "dz")
        assert [task.id for task in reordered] == [t3.id, t1.id, t2.id]
        assert [task.problem_number for task in reordered] == ["1", "2", "3"]
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_repo_reorder_rejects_mixed_groups(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks_reorder_mixed.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbTaskRepository(uploads_dir=tmp_path / "uploads")

        dz_task = repo.create_task(_task_data(number="1", problem_number="1", answer="dz-a"))
        kr_payload = _task_data(number="1", problem_number="1", answer="kr-a")
        kr_payload.content_type = "kr"
        kr_payload.mode = "kr"
        kr_payload.collection_id = "1:kr:1"
        kr_task = repo.create_task(kr_payload)

        ok = repo.reorder_tasks([dz_task.id, kr_task.id])
        assert ok is False

        dz_tasks = repo.get_tasks_by_number("1", "dz")
        kr_tasks = repo.get_tasks_by_number("1", "kr")
        assert [task.id for task in dz_tasks] == [dz_task.id]
        assert [task.id for task in kr_tasks] == [kr_task.id]
        assert dz_tasks[0].problem_number == "1"
        assert kr_tasks[0].problem_number == "1"
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_repo_reorder_renames_files_for_kr(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks_reorder_rename.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    (uploads_dir / "1_kr_1_image.png").write_bytes(b"img-task-1")
    (uploads_dir / "1_kr_2_image.png").write_bytes(b"img-task-2")
    (uploads_dir / "1_kr_1.txt").write_text("file-task-1", encoding="utf-8")
    (uploads_dir / "1_kr_2.txt").write_text("file-task-2", encoding="utf-8")

    try:
        repo = DbTaskRepository(uploads_dir=uploads_dir)

        payload1 = _task_data(number="1", problem_number="1", answer="a1", content_type="kr")
        payload1.image_filename = "1_kr_1_image.png"
        payload1.file_filename = "1_kr_1.txt"
        t1 = repo.create_task(payload1)

        payload2 = _task_data(number="1", problem_number="2", answer="a2", content_type="kr")
        payload2.image_filename = "1_kr_2_image.png"
        payload2.file_filename = "1_kr_2.txt"
        t2 = repo.create_task(payload2)

        ok = repo.reorder_tasks([t2.id, t1.id])
        assert ok is True

        reordered = repo.get_tasks_by_number("1", "kr")
        by_id = {task.id: task for task in reordered}

        assert by_id[t2.id].problem_number == "1"
        assert by_id[t2.id].image_filename == "1_kr_1_image.png"
        assert by_id[t2.id].file_filename == "1_kr_1.txt"

        assert by_id[t1.id].problem_number == "2"
        assert by_id[t1.id].image_filename == "1_kr_2_image.png"
        assert by_id[t1.id].file_filename == "1_kr_2.txt"

        assert (uploads_dir / "1_kr_1_image.png").read_bytes() == b"img-task-2"
        assert (uploads_dir / "1_kr_2_image.png").read_bytes() == b"img-task-1"
        assert (uploads_dir / "1_kr_1.txt").read_text(encoding="utf-8") == "file-task-2"
        assert (uploads_dir / "1_kr_2.txt").read_text(encoding="utf-8") == "file-task-1"
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_repo_reorder_uses_a_b_suffix_for_27(tmp_path: Path) -> None:
    db_file = tmp_path / "test_tasks_reorder_skip_27.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    (uploads_dir / "legacy_27_task1_a.txt").write_text("task1-a", encoding="utf-8")
    (uploads_dir / "legacy_27_task1_b.txt").write_text("task1-b", encoding="utf-8")
    (uploads_dir / "legacy_27_task2_a.txt").write_text("task2-a", encoding="utf-8")
    (uploads_dir / "legacy_27_task2_b.txt").write_text("task2-b", encoding="utf-8")

    try:
        repo = DbTaskRepository(uploads_dir=uploads_dir)

        payload1 = _task_data(number="27", problem_number="1", answer="a1", content_type="kr")
        payload1.file_filename = "legacy_27_task1_a.txt"
        payload1.file_b_filename = "legacy_27_task1_b.txt"
        t1 = repo.create_task(payload1)

        payload2 = _task_data(number="27", problem_number="2", answer="a2", content_type="kr")
        payload2.file_filename = "legacy_27_task2_a.txt"
        payload2.file_b_filename = "legacy_27_task2_b.txt"
        t2 = repo.create_task(payload2)

        ok = repo.reorder_tasks([t2.id, t1.id])
        assert ok is True

        reordered = repo.get_tasks_by_number("27", "kr")
        by_id = {task.id: task for task in reordered}

        assert by_id[t2.id].problem_number == "1"
        assert by_id[t2.id].file_filename == "27_kr_1_A.txt"
        assert by_id[t2.id].file_b_filename == "27_kr_1_Б.txt"

        assert by_id[t1.id].problem_number == "2"
        assert by_id[t1.id].file_filename == "27_kr_2_A.txt"
        assert by_id[t1.id].file_b_filename == "27_kr_2_Б.txt"

        assert (uploads_dir / "27_kr_1_A.txt").read_text(encoding="utf-8") == "task2-a"
        assert (uploads_dir / "27_kr_1_Б.txt").read_text(encoding="utf-8") == "task2-b"
        assert (uploads_dir / "27_kr_2_A.txt").read_text(encoding="utf-8") == "task1-a"
        assert (uploads_dir / "27_kr_2_Б.txt").read_text(encoding="utf-8") == "task1-b"
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()
