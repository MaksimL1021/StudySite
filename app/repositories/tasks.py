from dataclasses import dataclass
from typing import Protocol


@dataclass
class TaskData:
    id: str
    content_type: str
    template_type: str
    number: str
    problem_number: str
    text: str
    answer: str
    image_filename: str | None
    file_filename: str | None
    file_b_filename: str | None
    created_at: str
    created_by: str
    mode: str | None = None
    mode_version: int | None = None
    collection_id: str | None = None
    order_index: int | None = None
    prompt_type: str | None = None
    prompt_text: str | None = None
    answer_kind: str | None = None
    answer_payload: dict | None = None
    updated_at: str | None = None


class TaskRepository(Protocol):
    def list_tasks(self) -> list[TaskData]:
        ...

    def get_task(self, task_id: str) -> TaskData | None:
        ...

    def get_tasks_by_number(self, number: str, content_type: str) -> list[TaskData]:
        ...

    def create_task(self, data: TaskData) -> TaskData:
        ...

    def update_task(self, task_id: str, fields: dict) -> TaskData | None:
        ...

    def delete_task(self, task_id: str) -> bool:
        ...

    def reorder_tasks(self, task_ids: list[str]) -> bool:
        ...
