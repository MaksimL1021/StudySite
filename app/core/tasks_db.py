import json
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
    created_at: str = field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    created_by: str = ""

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
    created_by: str = "",
    problem_number: str = ""
) -> TaskRecord:
    tasks = _load_tasks()
    task = TaskRecord(
        content_type=content_type,
        template_type=template_type,
        number=number,
        problem_number=problem_number,
        text=text,
        answer=answer,
        image_filename=image_filename,
        file_filename=file_filename,
        created_by=created_by
    )
    tasks[task.id] = task
    _save_tasks(tasks)
    return task

def delete_task(task_id: str) -> bool:
    tasks = _load_tasks()
    if task_id not in tasks:
        return False
    del tasks[task_id]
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
