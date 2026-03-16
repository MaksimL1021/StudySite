"""
pages.py — Маршруты HTML-страниц.
Отдаёт Jinja2-шаблоны: главная, логин, номера, варианты, ссылки, админка.
"""

from fastapi import APIRouter, Request, Depends, Form
from fastapi.templating import Jinja2Templates
from starlette.responses import RedirectResponse

from app.core.auth import authenticate, list_users
from app.core.dependencies import get_current_user, require_auth, require_admin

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

    if content_type == "dz" and number in ["17", "18"]:
        return templates.TemplateResponse(
            "Шаблон3.html",
            {"request": request, "user": user, "number": number},
        )
    if content_type == "dz" and number == "19-21":
        return templates.TemplateResponse(
            "Шаблон4.html",
            {"request": request, "user": user, "number": number},
        )
    if content_type == "dz" and number == "26":
        return templates.TemplateResponse(
            "Шаблон6.html",
            {"request": request, "user": user, "number": number},
        )
    
    label = "КР" if content_type == "kr" else "ДЗ"
    return templates.TemplateResponse(
        "task_detail.html",
        {"request": request, "user": user, "number": number, "label": label},
    )


# ── Variants ──
@router.get("/variants")
async def page_variants(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Stub data — will come from DB later
    variants = [
        {"number": i, "description": f"Вариант ЕГЭ №{i}"}
        for i in range(1, 16)
    ]
    return templates.TemplateResponse("variants.html", {"request": request, "user": user, "variants": variants})


# ── Links ──
@router.get("/links")
async def page_links(request: Request, category: str = "all"):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Stub data
    categories = ["Все", "Видео", "Статьи", "PDF"]
    resources = [
        {"title": "Разбор задания №1 — YouTube", "url": "#", "type": "video", "category": "Видео"},
        {"title": "Теория по комбинаторике", "url": "#", "type": "link", "category": "Статьи"},
        {"title": "Шпаргалка по формулам", "url": "#", "type": "pdf", "category": "PDF"},
        {"title": "Разбор задания №5 — YouTube", "url": "#", "type": "video", "category": "Видео"},
        {"title": "Справочник по планиметрии", "url": "#", "type": "pdf", "category": "PDF"},
        {"title": "Как решать логарифмы", "url": "#", "type": "link", "category": "Статьи"},
    ]

    if category != "all" and category != "Все":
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

    users = list_users()
    return templates.TemplateResponse("admin.html", {"request": request, "user": user, "users": users})
