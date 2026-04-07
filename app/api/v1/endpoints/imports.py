from dataclasses import asdict
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.application.imports.services import TaskImportPipelineService
from app.core.dependencies import require_admin
from app.web.dependencies.services import get_task_service

router = APIRouter()
BASE_DIR = Path(__file__).resolve().parents[4]
UPLOADS_DIR = BASE_DIR / "app" / "static" / "uploads"
ALLOWED_IMPORT_ROOTS = [
    BASE_DIR / "import_data",
    BASE_DIR / "import_data_dz",
]


class TaskImportRequest(BaseModel):
    folder: str
    apply: bool = False
    created_by: str | None = None


def _resolve_folder(raw_folder: str) -> Path:
    candidate = Path(raw_folder)
    if not candidate.is_absolute():
        candidate = BASE_DIR / candidate
    candidate = candidate.resolve()

    if not candidate.exists() or not candidate.is_dir():
        raise HTTPException(status_code=404, detail="Import folder not found")

    for root in ALLOWED_IMPORT_ROOTS:
        root_resolved = root.resolve()
        if root_resolved in candidate.parents or candidate == root_resolved:
            return candidate

    raise HTTPException(
        status_code=400,
        detail="Import folder is outside allowed roots (import_data, import_data_dz)",
    )


@router.post("/tasks")
async def import_tasks(
    req: TaskImportRequest, admin=Depends(require_admin), task_service=Depends(get_task_service)
):
    folder = _resolve_folder(req.folder)

    pipeline = TaskImportPipelineService(
        task_service=task_service,
        uploads_dir=UPLOADS_DIR,
        created_by=req.created_by or admin.username,
    )
    report = pipeline.run(folder_path=str(folder), apply_changes=req.apply)
    return asdict(report)
