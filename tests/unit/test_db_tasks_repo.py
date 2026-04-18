from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.repositories.tasks import TaskData


def _task_data(number: str, problem_number: str, answer: str, created_by: str = "test") -> TaskData:
    return TaskData(
        id="",
        content_type="dz",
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
        mode="dz",
        mode_version=1,
        collection_id=f"{number}:dz:1",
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
        repo = DbTaskRepository()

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
        repo = DbTaskRepository()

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
        repo = DbTaskRepository()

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
        repo = DbTaskRepository()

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
