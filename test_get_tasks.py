import sys
from app.infrastructure.db.session import get_session_factory
from app.infrastructure.db.repositories.tasks_repo import DbTaskRepository
from app.application.tasks.services import TaskService

repo = DbTaskRepository()
service = TaskService(repo)
tasks = service.get_tasks_by_number("1", "kr")
print(f"Found {len(tasks)} tasks.")
