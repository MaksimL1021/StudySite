from fastapi import APIRouter, Form, Request
from starlette.responses import RedirectResponse

from app.core.auth import authenticate
from app.core.dependencies import get_current_user

from .common import templates


router = APIRouter()


@router.get("/")
async def page_home(request: Request):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    return templates.TemplateResponse(
        request=request,
        name="home.html",
        context={"request": request, "user": user},
    )


@router.get("/login")
async def page_login(request: Request, reset: int = 0):
    user = get_current_user(request)
    if user:
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse(
        request=request,
        name="login.html",
        context={
            "request": request,
            "user": None,
            "error": None,
            "notice": "Пароль обновлён. Войдите с новым паролем." if reset else None,
        },
    )


def _login_error(request: Request, message: str, login: str, unverified_email: str = ""):
    return templates.TemplateResponse(
        request=request,
        name="login.html",
        context={
            "request": request,
            "user": None,
            "error": message,
            "login": login,
            "unverified_email": unverified_email,
        },
    )


@router.post("/login")
async def page_login_post(
    request: Request,
    username: str = Form(...),
    password: str = Form(...),
):
    user = authenticate(username, password)
    if not user:
        return _login_error(request, "Неверный логин или пароль", username)
    if not user.email_verified:
        # Пароль верный, но почта не подтверждена: вход закрыт, как в SFC.
        # Адрес отдаём экрану, чтобы кнопка «Подтвердить почту» уже знала его.
        return _login_error(
            request,
            "Почта не подтверждена. Введите код из письма.",
            username,
            unverified_email=user.email,
        )
    request.session["username"] = user.username
    return RedirectResponse("/", status_code=302)


@router.get("/logout")
async def page_logout(request: Request):
    request.session.clear()
    return RedirectResponse("/login", status_code=302)
