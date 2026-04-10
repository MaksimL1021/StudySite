import pytest
from unittest.mock import MagicMock
from app.application.tasks.services import TaskService
from app.application.tasks.commands import CreateTaskCommand, UpdateTaskCommand
from app.application.tasks.queries import TaskPageQuery
from app.repositories.tasks import TaskData, TaskRepository


@pytest.fixture
def mock_task_repo():
    return MagicMock(spec=TaskRepository)


@pytest.fixture
def task_service(mock_task_repo):
    return TaskService(repository=mock_task_repo)


def test_list_tasks(task_service, mock_task_repo):
    mock_task_repo.list_tasks.return_value = [
        TaskData(
            id="1",
            content_type="kr",
            template_type="single_choice",
            number="1",
            problem_number="1",
            text="Solve 2+2",
            answer="4",
            image_filename="",
            file_filename="",
            file_b_filename="",
            created_at="2026-04-07",
            created_by="admin",
            mode="kr",
            mode_version=1,
            answer_kind="single",
            answer_payload={"value": "4"},
        )
    ]
    tasks = task_service.list_tasks()
    assert len(tasks) == 1
    assert tasks[0].id == "1"
    assert tasks[0].answer == "4"


def test_get_tasks_by_number(task_service, mock_task_repo):
    mock_task_repo.get_tasks_by_number.return_value = []

    tasks = task_service.get_tasks_by_number(number="5", content_type="kr")
    assert tasks == []
    mock_task_repo.get_tasks_by_number.assert_called_with(number="5", content_type="kr")


def test_build_task_page_view(task_service, mock_task_repo):
    mock_task_repo.get_tasks_by_number.return_value = []

    dto = task_service.build_task_page_view(TaskPageQuery(number="2", content_type="dz"))
    assert dto.number == "2"
    assert dto.content_type == "dz"
    assert dto.tasks == []


def test_create_task(task_service, mock_task_repo):
    cmd = CreateTaskCommand(
        content_type="kr",
        template_type="single_choice",
        number="5",
        text="New Task",
        answer="42",
        created_by="admin",
    )

    mock_task_repo.create_task.return_value = TaskData(
        id="t99",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="",
        text="New Task",
        answer="42",
        image_filename="",
        file_filename="",
        file_b_filename="",
        created_at="2026-04-07",
        created_by="admin",
        mode="kr",
        mode_version=1,
        collection_id="5:kr:1",
        order_index=None,
        prompt_type="text",
        prompt_text="New Task",
        answer_kind="single",
        answer_payload={"value": "42"},
    )

    dto = task_service.create_task(cmd)
    mock_task_repo.create_task.assert_called_once()
    assert dto.id == "t99"
    assert dto.answer == "42"


def test_update_task(task_service, mock_task_repo):
    cmd = UpdateTaskCommand(text="Updated Text", answer="99")
    mock_task_repo.get_task.return_value = TaskData(
        id="t1",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="",
        text="Old Text",
        answer="42",
        image_filename="",
        file_filename="",
        file_b_filename="",
        created_at="",
        created_by="admin",
        mode="kr",
        mode_version=1,
        answer_kind="single",
        answer_payload={"value": "42"},
    )
    mock_task_repo.update_task.return_value = TaskData(
        id="t1",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="",
        text="Updated Text",
        answer="99",
        image_filename="",
        file_filename="",
        file_b_filename="",
        created_at="",
        created_by="admin",
        mode="kr",
        mode_version=1,
        answer_kind="single",
        answer_payload={"value": "99"},
    )

    dto = task_service.update_task("t1", cmd)
    assert dto is not None
    assert dto.text == "Updated Text"
    assert dto.answer == "99"
    mock_task_repo.update_task.assert_called_once()


def test_update_task_allows_clearing_image_filename(task_service, mock_task_repo):
    cmd = UpdateTaskCommand(text="Updated Text", clear_image_filename=True)
    mock_task_repo.get_task.return_value = TaskData(
        id="t1",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="",
        text="Old Text",
        answer="42",
        image_filename="old.png",
        file_filename="",
        file_b_filename="",
        created_at="",
        created_by="admin",
        mode="kr",
        mode_version=1,
        answer_kind="single",
        answer_payload={"value": "42"},
    )
    mock_task_repo.update_task.return_value = TaskData(
        id="t1",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="",
        text="Updated Text",
        answer="42",
        image_filename=None,
        file_filename="",
        file_b_filename="",
        created_at="",
        created_by="admin",
        mode="kr",
        mode_version=1,
        answer_kind="single",
        answer_payload={"value": "42"},
    )

    dto = task_service.update_task("t1", cmd)
    assert dto is not None
    assert dto.image_filename is None

    _, kwargs = mock_task_repo.update_task.call_args
    assert kwargs["fields"]["image_filename"] is None


def test_delete_task(task_service, mock_task_repo):
    mock_task_repo.delete_task.return_value = True
    assert task_service.delete_task("t1") is True
    mock_task_repo.delete_task.assert_called_with("t1")


def test_reorder_tasks(task_service, mock_task_repo):
    mock_task_repo.reorder_tasks.return_value = True
    assert task_service.reorder_tasks(["t1", "t2"]) is True
    mock_task_repo.reorder_tasks.assert_called_with(["t1", "t2"])
