from app.application.tasks.dto import TaskDto
from app.web.presenters.tasks import task_to_template_model, tasks_to_template_models

def _mock_dto() -> TaskDto:
    return TaskDto(
        id="my_id_123",
        content_type="kr",
        template_type="single_choice",
        number="5",
        problem_number="1",
        text="A problem",
        answer="42",
        image_filename="pic.jpeg",
        file_filename="file.txt",
        file_b_filename="file2.txt",
        created_at="2026-01-01",
        created_by="admin",
        mode="kr",
        mode_version=1,
        answer_kind="single",
        answer_payload={"value": "42"}
    )

def test_task_to_template_model():
    dto = _mock_dto()
    model = task_to_template_model(dto)
    
    assert model["id"] == "my_id_123"
    assert model["content_type"] == "kr"
    assert model["text"] == "A problem"
    assert model["answer"] == "42"
    assert model["image_filename"] == "pic.jpeg"
    assert model["mode"] == "kr"
    assert model["answer_kind"] == "single"
    assert model["answer_payload"] == {"value": "42"}

def test_tasks_to_template_models():
    dto1 = _mock_dto()
    dto2 = _mock_dto()
    dto2.id = "other_id"
    
    models = tasks_to_template_models([dto1, dto2])
    assert set([m["id"] for m in models]) == {"my_id_123", "other_id"}
