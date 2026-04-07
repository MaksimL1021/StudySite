from app.domain.tasks.entities import _now_iso, TaskCollection, TaskAsset, Task
from app.common.enums import Mode, PromptType, AnswerKind

def test_now_iso_format():
    dt = _now_iso()
    # verify it matches roughly standard isoformat YYYY-MM-DDTHH:MM:SS
    assert "T" in dt
    assert 19 <= len(dt) <= 26
    
def test_task_collection_defaults():
    tc = TaskCollection(id="1", number="10", mode=Mode.KR)
    assert tc.mode_version == 1
    assert tc.title == ""
    assert tc.metadata == {}

def test_task_defaults():
    task = Task(
        id="task_1",
        collection_id="1",
        number="10",
        mode=Mode.KR,
        mode_version=2,
        template_type="single_choice",
        order_index=0,
        prompt_type=PromptType.TEXT,
        prompt_text="Solve this",
        answer_kind=AnswerKind.SINGLE,
        answer_payload={"value": "42"}
    )
    assert task.created_at != ""
    assert task.updated_at != ""
    assert task.created_by == ""
    
def test_task_asset_defaults():
    asset = TaskAsset(
        id="asset_1",
        task_id="task_1",
        role="test",
        storage_key="test_key"
    )
    assert asset.original_name == ""
    assert asset.mime_type == ""
    assert asset.size_bytes == 0
    assert asset.checksum == ""
