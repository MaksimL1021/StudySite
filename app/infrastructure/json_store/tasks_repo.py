from app.core import tasks_db
from app.repositories.tasks import TaskData, TaskRepository


class JsonTaskRepository(TaskRepository):
    def _to_task_data(self, record: tasks_db.TaskRecord) -> TaskData:
        return TaskData(
            id=record.id,
            content_type=record.content_type,
            template_type=record.template_type,
            number=record.number,
            problem_number=record.problem_number,
            text=record.text,
            answer=record.answer,
            image_filename=record.image_filename,
            file_filename=record.file_filename,
            file_b_filename=record.file_b_filename,
            created_at=record.created_at,
            created_by=record.created_by,
            mode=record.mode,
            mode_version=record.mode_version,
            collection_id=record.collection_id,
            order_index=record.order_index,
            prompt_type=record.prompt_type,
            prompt_text=record.prompt_text,
            answer_kind=record.answer_kind,
            answer_payload=record.answer_payload,
            updated_at=record.updated_at,
        )

    def list_tasks(self) -> list[TaskData]:
        return [self._to_task_data(task) for task in tasks_db.list_tasks()]

    def get_task(self, task_id: str) -> TaskData | None:
        task = next((item for item in tasks_db.list_tasks() if item.id == task_id), None)
        if not task:
            return None
        return self._to_task_data(task)

    def get_tasks_by_number(self, number: str, content_type: str) -> list[TaskData]:
        return [self._to_task_data(task) for task in tasks_db.get_tasks_by_number(number, content_type)]

    def create_task(self, data: TaskData) -> TaskData:
        created = tasks_db.create_task(
            content_type=data.content_type,
            template_type=data.template_type,
            number=data.number,
            problem_number=data.problem_number,
            text=data.text,
            answer=data.answer,
            image_filename=data.image_filename,
            file_filename=data.file_filename,
            file_b_filename=data.file_b_filename,
            created_by=data.created_by,
            mode=data.mode,
            mode_version=data.mode_version,
            collection_id=data.collection_id,
            order_index=data.order_index,
            prompt_type=data.prompt_type,
            prompt_text=data.prompt_text,
            answer_kind=data.answer_kind,
            answer_payload=data.answer_payload,
        )
        return self._to_task_data(created)

    def update_task(self, task_id: str, fields: dict) -> TaskData | None:
        updated = tasks_db.update_task(task_id, **fields)
        if not updated:
            return None
        return self._to_task_data(updated)

    def delete_task(self, task_id: str) -> bool:
        return tasks_db.delete_task(task_id)

    def reorder_tasks(self, task_ids: list[str]) -> bool:
        return tasks_db.reorder_tasks(task_ids)
