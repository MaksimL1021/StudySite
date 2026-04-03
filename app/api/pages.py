"""
pages.py — Маршруты HTML-страниц.
Отдаёт Jinja2-шаблоны: главная, логин, номера, варианты, ссылки, админка.
"""

from fastapi import APIRouter, Request, Depends, Form
from fastapi.templating import Jinja2Templates
from starlette.responses import RedirectResponse

from app.application.tasks.queries import TaskPageQuery
from app.application.tasks.services import TaskService
from app.application.links.services import LinkService
from app.application.variants.services import VariantService
from app.core.auth import authenticate, list_users
from app.core.dependencies import get_current_user, require_auth, require_admin
from app.web.dependencies.services import get_link_service, get_task_service, get_variant_service
from app.web.presenters.tasks import tasks_to_template_models

router = APIRouter()
templates = Jinja2Templates(directory="app/templates")
descs = {
    1: "Анализ информационных моделей",
    2: "Таблицы истинности логических выражений",
    3: "Поиск и сортировка в базах данных",
    4: "Кодирование и декодирование данных. Условие Фано",
    5: "Анализ алгоритмов для исполнителей",
    6: "Циклические алгоритмы для Исполнителя",
    7: "Кодирование графической и звуковой информации",
    8: "Комбинаторика",
    9: "Обработка числовой информации в электронных таблицах",
    10: "Поиск слова в текстовом документе",
    11: "Вычисление количества информации",
    12: "Машина Тьюринга",
    13: "IP адреса и маски",
    14: "Позиционные системы счисления",
    15: "Истинность логического выражения",
    16: "Вычисление значения рекурсивной функции",
    17: "Обработка целочисленных данных. Проверка делимости",
    18: "Динамическое программирование в электронных таблицах",
    19: "Теория игр",
    22: "Многопоточные вычисления",
    23: "Динамическое программирование (количество программ)",
    24: "Обработка символьных строк",
    25: "Обработка целочисленных данных. Поиск делителей",
    26: "Обработка данных с помощью сортировки",
    27: "Анализ данных"
}

def get_desc(num_str: str) -> str:
    if num_str in ("19-21", "19", "20", "21"):
        return "Теория игр"
    try:
        return descs.get(int(num_str), "Задание")
    except ValueError:
        return "Задание"



# ── Home ──
@router.get("/")
async def page_home(request: Request):
    user = get_current_user(request)
    return templates.TemplateResponse(request=request, name="home.html", context={"request": request, "user": user})


# ── Login ──
@router.get("/login")
async def page_login(request: Request):
    user = get_current_user(request)
    if user:
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse(request=request, name="login.html", context={"request": request, "user": None, "error": None})


@router.post("/login")
async def page_login_post(request: Request, username: str = Form(...), password: str = Form(...)):
    user = authenticate(username, password)
    if not user:
        return templates.TemplateResponse(request=request, name="login.html", context={"request": request, "user": None, "error": "Неверный логин или пароль"},
        )
    request.session["username"] = user.username
    return RedirectResponse("/", status_code=302)


# ── Logout ──
@router.get("/logout")
async def page_logout(request: Request):
    request.session.clear()
    return RedirectResponse("/login", status_code=302)


# ── Numbers ──
@router.get("/numbers")
async def page_numbers(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Stub data — will come from DB later

    numbers = []
    for i in range(1, 28):
        if i in [20, 21]:
            continue
        if i == 19:
            numbers.append({"number": "19-21", "description": get_desc("19-21")})
        else:
            numbers.append({"number": str(i), "description": get_desc(str(i))})
    return templates.TemplateResponse(request=request, name="numbers.html", context={"request": request, "user": user, "numbers": numbers})


# ── Number detail (КР / ДЗ) ──
@router.get("/numbers/{number}")
async def page_number_detail(request: Request, number: str):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    return templates.TemplateResponse(request=request, name="number_detail.html", context={"request": request, "user": user, "number": number, "desc": get_desc(number)},
    )


# ── КР / ДЗ page ──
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

    base_type = content_type.split('_')[0]
    if base_type not in ("kr", "dz"):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Неверный тип контента")

    normalized_type = base_type

    from app.core.template_routing import get_template_for_number
    template_name = get_template_for_number(number, normalized_type)
    
    page_dto = task_service.build_task_page_view(
        TaskPageQuery(number=number, content_type=content_type)
    )
    tasks = tasks_to_template_models(page_dto.tasks)
    
    if content_type.startswith('kr'):
        num = content_type[2:]
        label = f"КР {num}" if num else "КР"
    elif content_type.startswith('dz'):
        num = content_type[2:]
        label = f"ДЗ {num}" if num else "ДЗ"
    else:
        label = "КР" if content_type.startswith("kr") else "ДЗ"

    return templates.TemplateResponse(request=request, name=template_name, context={"request": request, "user": user, "number": number, "label": label, "tasks": tasks, "content_type": normalized_type, "desc": get_desc(number)},
    )


# ── Variants ──
@router.get("/variants")
async def page_variants(
    request: Request,
    variant_service: VariantService = Depends(get_variant_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    variants = variant_service.get_variants()
    return templates.TemplateResponse(request=request, name="variants.html", context={
        "request": request, 
        "user": user, 
        "real_variants": variants["real"],
        "yandex_variants": variants["yandex"],
        "author_variants": variants["author"],
    })


# ── Links ──
@router.get("/links")
async def page_links(
    request: Request,
    category: str = "Ссылки для подготовки к ЕГЭ",
    link_service: LinkService = Depends(get_link_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Категории
    categories = ["Ссылки для подготовки к ЕГЭ"]

    # Ресурсы
    all_links = link_service.list_links()
    for i, r in enumerate(all_links):
        r["_index"] = i

    if category != "all":
        resources = [r for r in all_links if r.get("category") == category]
    else:
        resources = all_links

    return templates.TemplateResponse(request=request, name="links.html", context={"request": request, "user": user, "categories": categories, "resources": resources, "active_category": category},
    )


# ── Admin panel ──
@router.get("/admin")
async def page_admin(request: Request):
    user = get_current_user(request)
    if not user or user.role != "admin":
        return RedirectResponse("/login", status_code=302)

    from app.core.tasks_db import list_tasks
    users = list_users()
    tasks = list_tasks()
    return templates.TemplateResponse(request=request, name="admin.html", context={"request": request, "user": user, "users": users, "tasks": tasks})

