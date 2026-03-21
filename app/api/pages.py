"""
pages.py — Маршруты HTML-страниц.
Отдаёт Jinja2-шаблоны: главная, логин, номера, варианты, ссылки, админка.
"""

from fastapi import APIRouter, Request, Depends, Form
from fastapi.templating import Jinja2Templates
from starlette.responses import RedirectResponse

from app.core.auth import authenticate, list_users
from app.core.dependencies import get_current_user, require_auth, require_admin
from app.core.variants_db import get_variants

router = APIRouter()
templates = Jinja2Templates(directory="app/templates")


# ── Home ──
@router.get("/")
async def page_home(request: Request):
    user = get_current_user(request)
    return templates.TemplateResponse("home.html", {"request": request, "user": user})


# ── Login ──
@router.get("/login")
async def page_login(request: Request):
    user = get_current_user(request)
    if user:
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse("login.html", {"request": request, "user": None, "error": None})


@router.post("/login")
async def page_login_post(request: Request, username: str = Form(...), password: str = Form(...)):
    user = authenticate(username, password)
    if not user:
        return templates.TemplateResponse(
            "login.html",
            {"request": request, "user": None, "error": "Неверный логин или пароль"},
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
            numbers.append({"number": "19-21", "description": "Задания №19-21"})
        else:
            numbers.append({"number": str(i), "description": f"Задание №{i}"})
    return templates.TemplateResponse("numbers.html", {"request": request, "user": user, "numbers": numbers})


# ── Number detail (КР / ДЗ) ──
@router.get("/numbers/{number}")
async def page_number_detail(request: Request, number: str):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    return templates.TemplateResponse(
        "number_detail.html",
        {"request": request, "user": user, "number": number},
    )


# ── КР / ДЗ page ──
@router.get("/numbers/{number}/{content_type}")
async def page_content_type(request: Request, number: str, content_type: str):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    from app.core.template_routing import get_template_for_number
    template_name = get_template_for_number(number, content_type)
    
    from app.core.tasks_db import get_tasks_by_number
    tasks = get_tasks_by_number(number, content_type)
    
    label = "КР" if content_type == "kr" else "ДЗ"
    return templates.TemplateResponse(
        template_name,
        {"request": request, "user": user, "number": number, "label": label, "tasks": tasks, "content_type": content_type},
    )


# ── Variants ──
@router.get("/variants")
async def page_variants(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    return templates.TemplateResponse("variants.html", {
        "request": request, 
        "user": user, 
        "real_variants": get_variants()['real'],
        "yandex_variants": get_variants()['yandex'],
        "author_variants": get_variants()['author'],
    })


# ── Links ──
@router.get("/links")
async def page_links(request: Request, category: str = "Ссылки для подготовки к ЕГЭ"):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Категории
    categories = ["Ссылки для подготовки к ЕГЭ"]

    # Ресурсы
    resources = [
        {"title": "Stepik — python для ЕГЭ по информатике", "url": "https://stepik.org/course/207789/syllabus?auth=login", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "Яндекс образование — основы python", "url": "https://education.yandex.ru/handbook/python", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "Школково — каталог задач", "url": "https://3.shkolkovo.online/catalogs", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "Яндекс учебник — каталог задач", "url": "https://education.yandex.ru/ege/inf/tasks?task_id=f8246c3d-58ba-4311-8004-b84fd854b406&category_id=166a2ff9-a833-4c0f-a819-0fc523af941f&category_id=8b6cf4d7-5ec9-4e22-94d3-0f35301f76a2&sort_by=newFirst&level=0&source=all", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "КЕГЭ — каталог задач", "url": "https://kompege.ru", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
    ]

    if category != "all":
        resources = [r for r in resources if r["category"] == category]

    return templates.TemplateResponse(
        "links.html",
        {"request": request, "user": user, "categories": categories, "resources": resources, "active_category": category},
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
    return templates.TemplateResponse("admin.html", {"request": request, "user": user, "users": users, "tasks": tasks})

