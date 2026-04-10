from app.application.tasks.commands import CreateTaskCommand, UpdateTaskCommand
from app.application.tasks.dto import TaskDto, TaskPageDto
from app.application.tasks.queries import TaskPageQuery
from app.domain.tasks.answer_schema import normalize_legacy_answer
from app.domain.tasks.value_objects import ContentSelector
from app.repositories.tasks import TaskData, TaskRepository


class TaskService:
    def __init__(self, repository: TaskRepository):
        self._repository = repository

    def _to_dto(self, data: TaskData) -> TaskDto:
        selector = ContentSelector.from_legacy(data.content_type)
        answer_kind = data.answer_kind
        answer_payload = data.answer_payload

        if not answer_kind or answer_payload is None:
            inferred_kind, canonical_payload, legacy = normalize_legacy_answer(
                template_type=data.template_type,
                raw_answer=data.answer,
            )
            answer_kind = inferred_kind.value
            answer_payload = canonical_payload
            data.answer = legacy

        return TaskDto(
            id=data.id,
            content_type=data.content_type,
            template_type=data.template_type,
            number=data.number,
            problem_number=data.problem_number,
            text=data.text,
            answer=data.answer,
            image_filename=data.image_filename,
            file_filename=data.file_filename,
            file_b_filename=data.file_b_filename,
            created_at=data.created_at,
            created_by=data.created_by,
            mode=data.mode or selector.mode.value,
            mode_version=data.mode_version or selector.mode_version,
            answer_kind=answer_kind,
            answer_payload=answer_payload,
        )

    def list_tasks(self) -> list[TaskDto]:
        return [self._to_dto(task) for task in self._repository.list_tasks()]

    def get_tasks_by_number(self, number: str, content_type: str) -> list[TaskDto]:
        return [
            self._to_dto(task)
            for task in self._repository.get_tasks_by_number(
                number=number, content_type=content_type
            )
        ]

    def get_task(self, task_id: str) -> TaskDto | None:
        task = self._repository.get_task(task_id)
        if not task:
            return None
        return self._to_dto(task)

    def build_task_page_view(self, query: TaskPageQuery) -> TaskPageDto:
        tasks = self.get_tasks_by_number(number=query.number, content_type=query.content_type)
        return TaskPageDto(number=query.number, content_type=query.content_type, tasks=tasks)

    def create_task(self, command: CreateTaskCommand) -> TaskDto:
        selector = ContentSelector.from_legacy(command.content_type)
        answer_kind, answer_payload, legacy_answer = normalize_legacy_answer(
            template_type=command.template_type,
            raw_answer=command.answer,
        )

        created = self._repository.create_task(
            TaskData(
                id="",
                content_type=command.content_type,
                template_type=command.template_type,
                number=command.number,
                problem_number=command.problem_number,
                text=command.text,
                answer=legacy_answer,
                image_filename=command.image_filename,
                file_filename=command.file_filename,
                file_b_filename=command.file_b_filename,
                created_at="",
                created_by=command.created_by,
                mode=selector.mode.value,
                mode_version=selector.mode_version,
                collection_id=f"{command.number}:{selector.mode.value}:{selector.mode_version}",
                order_index=int(command.problem_number)
                if command.problem_number.isdigit()
                else None,
                prompt_type="mixed"
                if command.text and command.image_filename
                else ("text" if command.text else "image"),
                prompt_text=command.text,
                answer_kind=answer_kind.value,
                answer_payload=answer_payload,
            )
        )

        return self._to_dto(created)

    def update_task(self, task_id: str, command: UpdateTaskCommand) -> TaskDto | None:
        current = self._repository.get_task(task_id)
        if not current:
            return None

        patch: dict = {}
        if command.text is not None:
            patch["text"] = command.text
            patch["prompt_text"] = command.text

        if command.image_filename is not None:
            patch["image_filename"] = command.image_filename
        elif command.clear_image_filename:
            patch["image_filename"] = None

        if command.file_filename is not None:
            patch["file_filename"] = command.file_filename

        if command.file_b_filename is not None:
            patch["file_b_filename"] = command.file_b_filename

        if command.prompt_type is not None:
            patch["prompt_type"] = command.prompt_type

        if command.prompt_text is not None:
            patch["prompt_text"] = command.prompt_text

        if command.answer is not None:
            answer_kind, answer_payload, legacy_answer = normalize_legacy_answer(
                template_type=current.template_type,
                raw_answer=command.answer,
            )
            patch["answer"] = legacy_answer
            patch["answer_kind"] = answer_kind.value
            patch["answer_payload"] = answer_payload

        updated = self._repository.update_task(task_id=task_id, fields=patch)
        if not updated:
            return None
        return self._to_dto(updated)

    def delete_task(self, task_id: str) -> bool:
        return self._repository.delete_task(task_id)

    def reorder_tasks(self, task_ids: list[str]) -> bool:
        return self._repository.reorder_tasks(task_ids)
