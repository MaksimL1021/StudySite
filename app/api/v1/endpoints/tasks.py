import os
import shutil
import uuid
import re
from dataclasses import asdict
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Form, UploadFile, File
from pathlib import Path

from app.application.tasks.commands import CreateTaskCommand, UpdateTaskCommand
from app.application.tasks.services import TaskService
from app.core.dependencies import require_admin
from app.web.dependencies.services import get_task_service

router = APIRouter()

UPLOAD_DIR = Path("app/static/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def secure_filename(filename: str) -> str:
    filename = filename.replace("\\", "/").split("/")[-1]
    filename = re.sub(r"[\x00-\x1f]", "", filename)
    if not filename:
        filename = "unnamed"
    return filename


@router.get("/")
async def api_list_tasks(
    request: Request,
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    return [asdict(task) for task in task_service.list_tasks()]


@router.post("/")
async def api_create_task(
    request: Request,
    content_type: str = Form(...),
    template_type: str = Form(...),
    number: str = Form(...),
    problem_number: str = Form(""),
    text: str = Form(""),
    answer: str = Form(...),
    image: Optional[UploadFile] = File(None),
    attached_file: Optional[UploadFile] = File(None),
    attached_file_b: Optional[UploadFile] = File(None),
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    has_text = bool(text and text.strip())
    has_image = bool(image and image.filename and image.filename.strip())
    has_file = bool(attached_file and attached_file.filename and attached_file.filename.strip())
    has_file_b = bool(
        attached_file_b and attached_file_b.filename and attached_file_b.filename.strip()
    )

    if has_text and has_image:
        raise HTTPException(
            status_code=400,
            detail="Укажите либо текст задания, либо фотографию. Оба варианта одновременно прикреплять нельзя.",
        )
    if not has_text and not has_image:
        raise HTTPException(
            status_code=400, detail="Необходимо указать текст задания или прикрепить фотографию."
        )

    if template_type in ["2", "3", "6", "7"]:
        if template_type == "7":
            if not has_file or not has_file_b:
                raise HTTPException(
                    status_code=400,
                    detail="Для 27 задания (шаблон 7) обязательно прикрепление и Файла А, и Файла Б.",
                )
        else:
            if not has_file:
                raise HTTPException(
                    status_code=400, detail="Для данного шаблона обязательно прикрепление файла."
                )

    image_filename = None
    if image and image.filename and image.filename.strip():
        safe_image_name = secure_filename(image.filename)
        ext = os.path.splitext(safe_image_name)[1]
        image_filename = f"{uuid.uuid4().hex}{ext}"
        with open(UPLOAD_DIR / image_filename, "wb") as f:
            shutil.copyfileobj(image.file, f)

    file_filename = None
    if attached_file and attached_file.filename and attached_file.filename.strip():
        safe_name = secure_filename(attached_file.filename)
        file_filename = f"{uuid.uuid4().hex}_original_{safe_name}"
        with open(UPLOAD_DIR / file_filename, "wb") as f:
            shutil.copyfileobj(attached_file.file, f)

    file_b_filename = None
    if attached_file_b and attached_file_b.filename and attached_file_b.filename.strip():
        safe_name_b = secure_filename(attached_file_b.filename)
        file_b_filename = f"{uuid.uuid4().hex}_original_{safe_name_b}"
        with open(UPLOAD_DIR / file_b_filename, "wb") as f:
            shutil.copyfileobj(attached_file_b.file, f)

    task = task_service.create_task(
        CreateTaskCommand(
            content_type=content_type,
            template_type=template_type,
            number=number,
            problem_number=problem_number,
            text=text,
            answer=answer,
            image_filename=image_filename,
            file_filename=file_filename,
            file_b_filename=file_b_filename,
            created_by=admin.username,
        )
    )
    return asdict(task)


@router.delete("/{task_id}")
async def api_delete_task(
    task_id: str,
    request: Request,
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    ok = task_service.delete_task(task_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"ok": True}


from pydantic import BaseModel


class ReorderRequest(BaseModel):
    task_ids: list[str]


@router.post("/reorder")
async def api_reorder_tasks(
    req: ReorderRequest,
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    task_service.reorder_tasks(req.task_ids)
    return {"ok": True}


@router.put("/{task_id}")
async def api_update_task(
    task_id: str,
    request: Request,
    text: str = Form(None),
    answer: str = Form(None),
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    updated = task_service.update_task(
        task_id=task_id,
        command=UpdateTaskCommand(text=text, answer=answer),
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")

    return asdict(updated)
