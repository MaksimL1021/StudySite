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
            "group_title": "Учебный год 2025/2026",
            "variants": [
                {"title": "Демоверсия", "url": "https://kompege.ru/variant?kim=25107025"},
                {"title": "ЕГКР 13.12.25", "url": "https://kompege.ru/variant?kim=25135392"},
                {"title": "Апробация 04.03.26", "url": "https://kompege.ru/variant?kim=25163454"},
                {"title": "Апробация 04.03.26 ||", "url": "https://kompege.ru/variant?kim=25164989"}
            ]
        }
    ]
    
    yandex_variants = [
        {
            "group_title": "Учебный год 2025/2026",
            "variants": [
                {"title": "Вариант 1", "url": "https://education.yandex.ru/ege/inf/variants/1decd02c-afee-4aa5-8ec7-894193d09b6d/task/1?start=1"},
                {"title": "Вариант 2", "url": "https://education.yandex.ru/ege/inf/variants/1a3ef411-5279-45cd-b289-f28ce60c1e98/task/1?start=1"},
                {"title": "Вариант 3", "url": "https://education.yandex.ru/ege/inf/variants/b6ef96f5-76bf-4431-944a-41dc71fae510/task/1?start=1"},
                {"title": "Вариант 4", "url": "https://education.yandex.ru/ege/inf/variants/150e8d92-f069-48fc-8fc9-19abe03284de/task/1?start=1"},
                {"title": "Вариант 5", "url": "https://education.yandex.ru/ege/inf/variants/a6a4b4dd-d13a-41ef-966e-116b4d116acc/task/1?start=1"},
                {"title": "Вариант 6", "url": "https://education.yandex.ru/ege/inf/variants/1702dcb6-47f6-4681-8306-545fc6426aa5/task/1?start=1"},
                {"title": "Вариант 7", "url": "https://education.yandex.ru/ege/inf/variants/f8ea37b1-c785-4244-b1d0-f931a42a12e6/task/1?start=1"},
                {"title": "Вариант 8", "url": "https://education.yandex.ru/ege/inf/variants/df420cd1-49fb-4a15-9fbe-53256c5ba422/task/1?start=1"}
            ]
        }
    ]
    
    author_variants = [
        {
            "year": "Учебный год 2025/2026",
            "authors": [
                {
                    "author_name": "В. Лашин и К. Иглина",
                    "variants": [
                        {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25114534"},
                        {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25116548"},
                        {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25120738"},
                        {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25126584"},
                        {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25136078"},
                        {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25147031"},
                        {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25155916"},
                        {"title": "Вариант 8", "url": "https://kompege.ru/variant?kim=25167211"}
                    ]
                },
                {
                    "author_name": "Л. Шастин и Д. Бахтиева",
                    "variants": [
                        {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25112400"},
                        {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25121225"},
                        {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25141101"},
                        {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25141693"},
                        {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25149146"},
                        {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25143017"},
                        {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25165560"}
                    ]
                },
                {
                    "author_name": "С. Сергеев и М. Вардоева",
                    "variants": [
                        {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25122069"},
                        {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25124687"},
                        {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25134173"},
                        {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25142942"},
                        {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25151832"}
                    ]
                },
                {
                    "author_name": "Д. Байт",
                    "variants": [
                        {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25109507"},
                        {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25115343"},
                        {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25124397"},
                        {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25135264"},
                        {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25143077"},
                        {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25154203"}
                    ]
                },
                {
                    "author_name": "А. Рогов",
                    "variants": [
                        {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25138308"},
                        {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25138309"},
                        {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25138311"},
                        {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25138312"},
                        {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25138313"},
                        {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25138319"},
                        {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25140442"},
                        {"title": "Вариант 8", "url": "https://kompege.ru/variant?kim=25140443"},
                        {"title": "Вариант 9", "url": "https://kompege.ru/variant?kim=25140444"},
                        {"title": "Вариант 10", "url": "https://kompege.ru/variant?kim=25140445"}
                    ]
                }
            ]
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
