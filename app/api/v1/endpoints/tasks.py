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


def _has_upload(upload: Optional[UploadFile]) -> bool:
    return bool(upload and upload.filename and upload.filename.strip())


def _save_image(upload: UploadFile) -> str:
    safe_image_name = secure_filename(upload.filename or "")
    ext = os.path.splitext(safe_image_name)[1]
    image_filename = f"{uuid.uuid4().hex}{ext}"
    with open(UPLOAD_DIR / image_filename, "wb") as f:
        shutil.copyfileobj(upload.file, f)
    return image_filename


def _save_attachment(upload: UploadFile) -> str:
    safe_name = secure_filename(upload.filename or "")
    file_filename = f"{uuid.uuid4().hex}_original_{safe_name}"
    with open(UPLOAD_DIR / file_filename, "wb") as f:
        shutil.copyfileobj(upload.file, f)
    return file_filename


def _remove_upload(filename: str | None) -> None:
    if not filename:
        return
    path = UPLOAD_DIR / filename
    try:
        path.unlink(missing_ok=True)
    except Exception:
        pass


@router.get("/")
async def api_list_tasks(
    request: Request,
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    return [asdict(task) for task in task_service.list_tasks()]


@router.get("/{task_id}")
async def api_get_task(
    task_id: str,
    request: Request,
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    task = task_service.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    return asdict(task)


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
    has_image = _has_upload(image)
    has_file = _has_upload(attached_file)
    has_file_b = _has_upload(attached_file_b)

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

    image_filename = _save_image(image) if has_image and image else None
    file_filename = _save_attachment(attached_file) if has_file and attached_file else None
    file_b_filename = _save_attachment(attached_file_b) if has_file_b and attached_file_b else None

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
        raise HTTPException(status_code=404, detail="Задача не найдена")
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
    ok = task_service.reorder_tasks(req.task_ids)
    if not ok:
        raise HTTPException(status_code=400, detail="Некорректные данные перестановки задач.")
    return {"ok": True}


@router.put("/{task_id}")
async def api_update_task(
    task_id: str,
    request: Request,
    text: str = Form(""),
    condition_type: str = Form(""),
    answer: str = Form(None),
    image: Optional[UploadFile] = File(None),
    attached_file: Optional[UploadFile] = File(None),
    attached_file_b: Optional[UploadFile] = File(None),
    admin=Depends(require_admin),
    task_service: TaskService = Depends(get_task_service),
):
    current = task_service.get_task(task_id)
    if not current:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    has_new_image = _has_upload(image)
    has_new_file = _has_upload(attached_file)
    has_new_file_b = _has_upload(attached_file_b)

    current_condition = "text" if (current.text and current.text.strip()) else "image"
    resolved_condition = condition_type or current_condition

    stripped_text = (text or "").strip()
    next_text = current.text or ""
    next_image_filename = current.image_filename

    new_image_filename: str | None = None
    new_file_filename: str | None = None
    new_file_b_filename: str | None = None

    if resolved_condition == "text":
        if not stripped_text:
            raise HTTPException(status_code=400, detail="Текст задания не может быть пустым.")
        next_text = stripped_text
        next_image_filename = None
    elif resolved_condition == "image":
        next_text = ""
        if has_new_image and image:
            new_image_filename = _save_image(image)
            next_image_filename = new_image_filename
        elif current.image_filename:
            next_image_filename = current.image_filename
        else:
            raise HTTPException(
                status_code=400,
                detail="Для режима с фотографией загрузите изображение.",
            )
    else:
        raise HTTPException(status_code=400, detail="Некорректный тип условия задачи.")

    next_file_filename = current.file_filename
    next_file_b_filename = current.file_b_filename

    if has_new_file and attached_file:
        new_file_filename = _save_attachment(attached_file)
        next_file_filename = new_file_filename

    if has_new_file_b and attached_file_b:
        new_file_b_filename = _save_attachment(attached_file_b)
        next_file_b_filename = new_file_b_filename

    template_type = current.template_type
    if template_type == "7":
        if not next_file_filename or not next_file_b_filename:
            _remove_upload(new_image_filename)
            _remove_upload(new_file_filename)
            _remove_upload(new_file_b_filename)
            raise HTTPException(
                status_code=400,
                detail="Для 27 задания (шаблон 7) обязательны Файл А и Файл Б.",
            )
    elif template_type in ["2", "3", "6"]:
        if not next_file_filename:
            _remove_upload(new_image_filename)
            _remove_upload(new_file_filename)
            _remove_upload(new_file_b_filename)
            raise HTTPException(
                status_code=400,
                detail="Для данного шаблона обязательно прикрепление файла.",
            )

    try:
        updated = task_service.update_task(
            task_id=task_id,
            command=UpdateTaskCommand(
                text=next_text,
                answer=answer,
                image_filename=next_image_filename,
                file_filename=next_file_filename,
                file_b_filename=next_file_b_filename,
                clear_image_filename=resolved_condition == "text",
                prompt_type="text" if next_text else "image",
                prompt_text=next_text,
            ),
        )
    except ValueError as exc:
        _remove_upload(new_image_filename)
        _remove_upload(new_file_filename)
        _remove_upload(new_file_b_filename)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception:
        _remove_upload(new_image_filename)
        _remove_upload(new_file_filename)
        _remove_upload(new_file_b_filename)
        raise

    if not updated:
        _remove_upload(new_image_filename)
        _remove_upload(new_file_filename)
        _remove_upload(new_file_b_filename)
        raise HTTPException(status_code=404, detail="Задача не найдена")

    replaced_image = (current.image_filename != updated.image_filename) and current.image_filename
    replaced_file = (current.file_filename != updated.file_filename) and current.file_filename
    replaced_file_b = (
        current.file_b_filename != updated.file_b_filename
    ) and current.file_b_filename

    if replaced_image:
        _remove_upload(current.image_filename)
    if replaced_file:
        _remove_upload(current.file_filename)
    if replaced_file_b:
        _remove_upload(current.file_b_filename)

    return asdict(updated)
