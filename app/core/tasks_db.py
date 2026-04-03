import json
import re
import uuid
from dataclasses import dataclass, field, asdict
from datetime import datetime
from pathlib import Path

DATA_DIR = Path("data")
TASKS_FILE = DATA_DIR / "tasks.json"

@dataclass
class TaskRecord:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    content_type: str = "dz" # "dz" или "kr"
    template_type: str = "1"
    number: str = "1"
    problem_number: str = ""
    text: str = ""
    answer: str = ""
    image_filename: str | None = None
    file_filename: str | None = None
    file_b_filename: str | None = None
    created_at: str = field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    created_by: str = ""
    mode: str | None = None
    mode_version: int | None = None
    collection_id: str | None = None
    order_index: int | None = None
    prompt_type: str | None = None
    prompt_text: str | None = None
    answer_kind: str | None = None
    answer_payload: dict | None = None
    updated_at: str | None = None


_CONTENT_TYPE_RE = re.compile(r"^(kr|dz)(?:[_v-]?(\d+))?$")


def _derive_mode(content_type: str) -> tuple[str, int]:
    match = _CONTENT_TYPE_RE.match((content_type or "").strip().lower())
    if match:
        mode, version = match.groups()
        return mode, int(version) if version else 1
    if str(content_type).lower().startswith("kr"):
        return "kr", 1
    return "dz", 1

def _load_tasks() -> dict[str, TaskRecord]:
    if not TASKS_FILE.exists():
        DATA_DIR.mkdir(exist_ok=True)
        with open(TASKS_FILE, "w", encoding="utf-8") as f:
            json.dump({}, f)
        return {}
    
    with open(TASKS_FILE, "r", encoding="utf-8") as f:
        try:
            data = json.load(f)
            return {k: TaskRecord(**v) for k, v in data.items()}
        except json.JSONDecodeError:
            return {}

def _save_tasks(tasks: dict[str, TaskRecord]):
    DATA_DIR.mkdir(exist_ok=True)
    with open(TASKS_FILE, "w", encoding="utf-8") as f:
        json.dump({k: asdict(v) for k, v in tasks.items()}, f, indent=4, ensure_ascii=False)

def create_task(
    content_type: str,
    template_type: str,
    number: str,
    text: str,
    answer: str,
    image_filename: str | None = None,
    file_filename: str | None = None,
    file_b_filename: str | None = None,
    created_by: str = "",
    problem_number: str = "",
    mode: str | None = None,
    mode_version: int | None = None,
    collection_id: str | None = None,
    order_index: int | None = None,
    prompt_type: str | None = None,
    prompt_text: str | None = None,
    answer_kind: str | None = None,
    answer_payload: dict | None = None,
) -> TaskRecord:
    tasks = _load_tasks()
    
    group_tasks = []
    for t in tasks.values():
        if t.content_type == content_type and t.number == number:
            group_tasks.append(t)
            
    group_tasks.sort(key=lambda x: int(x.problem_number) if x.problem_number.isdigit() else 999)
    
    if not problem_number:
        problem_number = str(len(group_tasks) + 1)
        
    target_pos = int(problem_number)
    derived_mode, derived_mode_version = _derive_mode(content_type)
    
    task = TaskRecord(
        content_type=content_type,
        template_type=template_type,
        number=number,
        problem_number=str(target_pos),
        text=text,
        answer=answer,
        image_filename=image_filename,
        file_filename=file_filename,
        file_b_filename=file_b_filename,
        created_by=created_by,
        mode=mode or derived_mode,
        mode_version=mode_version or derived_mode_version,
        collection_id=collection_id or f"{number}:{mode or derived_mode}:{mode_version or derived_mode_version}",
        order_index=order_index or target_pos,
        prompt_type=prompt_type or ("mixed" if text and image_filename else ("text" if text else "image")),
        prompt_text=prompt_text if prompt_text is not None else text,
        answer_kind=answer_kind,
        answer_payload=answer_payload,
        updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    )
    
    for t in group_tasks:
        cur_pos = int(t.problem_number) if t.problem_number.isdigit() else 999
        if cur_pos >= target_pos:
            t.problem_number = str(cur_pos + 1)
            tasks[t.id] = t
            
    tasks[task.id] = task
    _save_tasks(tasks)
    return task

def delete_task(task_id: str) -> bool:
    tasks = _load_tasks()
    if task_id not in tasks:
        return False
        
    task_to_delete = tasks[task_id]
    content_type = task_to_delete.content_type
    number = task_to_delete.number
    deleted_pos = int(task_to_delete.problem_number) if task_to_delete.problem_number.isdigit() else 999
    
    del tasks[task_id]
    
    for t in tasks.values():
        if t.content_type == content_type and t.number == number:
            cur_pos = int(t.problem_number) if t.problem_number.isdigit() else 999
            if cur_pos > deleted_pos:
                t.problem_number = str(cur_pos - 1)
                
    _save_tasks(tasks)
    return True

def list_tasks() -> list[TaskRecord]:
    tasks = _load_tasks()
    return list(tasks.values())

def get_tasks_by_number(number: str, content_type: str) -> list[TaskRecord]:
    tasks = list_tasks()
    return [t for t in tasks if t.number == number and t.content_type == content_type]

def reorder_tasks(task_ids: list[str]) -> bool:
    tasks = _load_tasks()
    new_tasks = {}
    for idx, tid in enumerate(task_ids, start=1):
        if tid in tasks:
            tasks[tid].problem_number = str(idx)
            new_tasks[tid] = tasks[tid]
    for tid, task in tasks.items():
        if tid not in new_tasks:
            new_tasks[tid] = task
    _save_tasks(new_tasks)
    return True

def update_task(task_id: str, **kwargs) -> TaskRecord | None:
    tasks = _load_tasks()
    if task_id not in tasks:
        return None
    
    task = tasks[task_id]
    for k, v in kwargs.items():
        if hasattr(task, k) and v is not None:
            setattr(task, k, v)

    task.updated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            
    tasks[task_id] = task
    _save_tasks(tasks)
    return task
