from dataclasses import dataclass


@dataclass
class TaskDto:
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
    mode: str
    mode_version: int
    answer_kind: str
    answer_payload: dict


@dataclass
class TaskPageDto:
    number: str
    content_type: str
    tasks: list[TaskDto]
