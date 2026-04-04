from fastapi import APIRouter, Depends, HTTPException, Request
from starlette.responses import RedirectResponse
from typing import TypedDict

from app.application.tasks.queries import TaskPageQuery
from app.application.tasks.services import TaskService
from app.core.dependencies import get_current_user
from app.core.template_routing import get_template_for_number
from app.domain.tasks.value_objects import build_content_label, normalize_content_type
from app.web.dependencies.services import get_task_service
from app.web.presenters.tasks import tasks_to_template_models

from .common import get_desc, templates


router = APIRouter()


class NumberCard(TypedDict):
    number: str
    description: str


NUMBER_SEQUENCE: tuple[str, ...] = (
    *(str(i) for i in range(1, 19)),
    "19-21",
    *(str(i) for i in range(22, 28)),
)


def build_numbers_cards() -> list[NumberCard]:
    return [
        {"number": number, "description": get_desc(number)}
        for number in NUMBER_SEQUENCE
    ]


@router.get("/numbers")
async def page_numbers(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    return templates.TemplateResponse(
        request=request,
        name="numbers.html",
        context={"request": request, "user": user, "numbers": build_numbers_cards()},
    )


@router.get("/numbers/{number}")
async def page_number_detail(request: Request, number: str):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    return templates.TemplateResponse(
        request=request,
        name="number_detail.html",
        context={
            "request": request,
            "user": user,
            "number": number,
            "desc": get_desc(number),
        },
    )


@router.get("/numbers/{number}/{content_type}")
async def page_content_type(
    request: Request,
    number: str,
    content_type: str,
    task_service: TaskService = Depends(get_task_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    try:
        normalized_type = normalize_content_type(content_type)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Неверный тип контента") from exc

    template_name = get_template_for_number(number, content_type)
    page_dto = task_service.build_task_page_view(
        TaskPageQuery(number=number, content_type=content_type)
    )
    tasks = tasks_to_template_models(page_dto.tasks)

    return templates.TemplateResponse(
        request=request,
        name=template_name,
        context={
            "request": request,
            "user": user,
            "number": number,
            "label": build_content_label(content_type),
            "tasks": tasks,
            "content_type": normalized_type,
            "desc": get_desc(number),
        },
    )
