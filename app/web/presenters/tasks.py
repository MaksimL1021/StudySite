from app.application.tasks.dto import TaskDto


def task_to_template_model(task: TaskDto) -> dict:
    return {
        "id": task.id,
        "content_type": task.content_type,
        "template_type": task.template_type,
        "number": task.number,
        "problem_number": task.problem_number,
        "text": task.text,
        "answer": task.answer,
        "image_filename": task.image_filename,
        "file_filename": task.file_filename,
        "file_b_filename": task.file_b_filename,
        "created_at": task.created_at,
        "created_by": task.created_by,
        "mode": task.mode,
        "mode_version": task.mode_version,
        "answer_kind": task.answer_kind,
        "answer_payload": task.answer_payload,
    }


def tasks_to_template_models(tasks: list[TaskDto]) -> list[dict]:
    return [task_to_template_model(task) for task in tasks]
