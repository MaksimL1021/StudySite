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

    from app.core.template_routing import get_template_for_number
    template_name = get_template_for_number(number, content_type)
    
    label = "КР" if content_type == "kr" else "ДЗ"
    return templates.TemplateResponse(
        template_name,
        {"request": request, "user": user, "number": number, "label": label},
    )


# ── Variants ──
@router.get("/variants")
async def page_variants(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Stub data — will come from DB later
    real_variants = [
        {
            "group_title": "Варианты за 2025/2026 учебный год",
            "variants": [{"number": i, "title": "Основная волна 10.07.25"} for i in range(1, 11)]
        },
        {
            "group_title": "Варианты за 2024/2025 учебный год",
            "variants": [{"number": i + 10, "title": "Досрочная волна 06.04.24"} for i in range(1, 11)]
        }
    ]
    
    yandex_variants = [
        {
            "group_title": "Варианты за 2025/2026 учебный год",
            "variants": [{"number": i, "title": f"Вариант {i}"} for i in range(1, 11)]
        },
        {
            "group_title": "Варианты за 2024/2025 учебный год",
            "variants": [{"number": i + 10, "title": f"Вариант {i}"} for i in range(1, 11)]
        }
    ]
    
    author_variants = [
        {
            "group_title": "Варианты за 2025/2026 учебный год",
            "variants": [{"number": i, "title": f"Вариант {i}"} for i in range(1, 11)]
        },
        {
            "group_title": "Варианты за 2024/2025 учебный год",
            "variants": [{"number": i + 10, "title": f"Вариант {i}"} for i in range(1, 11)]
        }
    ]

    return templates.TemplateResponse("variants.html", {
        "request": request, 
        "user": user, 
        "real_variants": real_variants,
        "yandex_variants": yandex_variants,
        "author_variants": author_variants
    })


# ── Links ──
@router.get("/links")
async def page_links(request: Request, category: str = "Ссылки для подготовки к ЕГЭ"):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    # Категории
    categories = ["Все ссылки", "Ссылки для подготовки к ЕГЭ"]
    
    # Ресурсы
    resources = [
        {"title": "Stepik — python для ЕГЭ по информатике", "url": "https://stepik.org/course/207789/syllabus?auth=login", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "Яндекс образование — основы python", "url": "https://education.yandex.ru/handbook/python", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
        {"title": "Школково — каталог задач", "url": "https://3.shkolkovo.online/catalogs", "type": "link", "category": "Ссылки для подготовки к ЕГЭ"},
    ]

    if category != "all" and category != "Все ссылки":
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
