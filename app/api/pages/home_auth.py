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
async def page_login(request: Request):
    user = get_current_user(request)
    if user:
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse(
        request=request,
        name="login.html",
        context={"request": request, "user": None, "error": None},
    )


@router.post("/login")
async def page_login_post(
    request: Request,
    username: str = Form(...),
    password: str = Form(...),
):
    user = authenticate(username, password)
    if not user:
        return templates.TemplateResponse(
            request=request,
            name="login.html",
            context={
                "request": request,
                "user": None,
                "error": "Неверный логин или пароль",
            },
        )
    request.session["username"] = user.username
    return RedirectResponse("/", status_code=302)


@router.get("/logout")
async def page_logout(request: Request):
    request.session.clear()
    return RedirectResponse("/login", status_code=302)
