from dataclasses import dataclass


@dataclass
class CreateTaskCommand:
    content_type: str
    template_type: str
    number: str
    text: str
    answer: str
    created_by: str
    problem_number: str = ""
    image_filename: str | None = None
    file_filename: str | None = None
    file_b_filename: str | None = None


@dataclass
class UpdateTaskCommand:
    text: str | None = None
    answer: str | None = None
    image_filename: str | None = None
    file_filename: str | None = None
    file_b_filename: str | None = None
    clear_image_filename: bool = False
    prompt_type: str | None = None
    prompt_text: str | None = None
