"""Страницы саморегистрации: заведение аккаунта и подтверждение почты кодом.

Обработчики объявлены обычными `def`, а не `async def`: внутри синхронная
отправка письма по SMTP, и FastAPI уводит такие обработчики в пул потоков сам,
то есть цикл событий на время отправки не стоит.
"""

from fastapi import APIRouter, Depends, Form, Request
from starlette.responses import RedirectResponse

from app.application.auth.registration import RegistrationService
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.infrastructure.email.templates import plural_minutes
from app.web.dependencies.services import get_registration_service

from .common import templates


router = APIRouter()

_BAD_CODE = "Код неверный или устарел. Запросите новый."


def _code_sent_notice() -> str:
    """Срок берём из настроек, чтобы подпись на экране и в письме не разъехались."""
    return (
        "Мы отправили код на вашу почту. "
        f"Он действует {plural_minutes(settings.VERIFICATION_TTL_MINUTES)}."
    )


def _reset_sent_notice() -> str:
    return (
        "Если аккаунт с такой почтой есть, код уже отправлен. "
        f"Он действует {plural_minutes(settings.RESET_TTL_MINUTES)}."
    )


def _verify_redirect(email: str, sent: bool = False) -> RedirectResponse:
    suffix = "&sent=1" if sent else ""
    return RedirectResponse(f"/verify?email={email}{suffix}", status_code=302)


@router.get("/register")
def page_register(request: Request):
    if get_current_user(request):
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse(
        request=request,
        name="register.html",
        context={"request": request, "user": None, "error": None, "form": {}},
    )


@router.post("/register")
def page_register_post(
    request: Request,
    name: str = Form(""),
    email: str = Form(...),
    password: str = Form(...),
    service: RegistrationService = Depends(get_registration_service),
):
    result = service.register(email=email, password=password, name=name)
    if result.user is None:
        return templates.TemplateResponse(
            request=request,
            name="register.html",
            context={
                "request": request,
                "user": None,
                "error": result.error,
                "email_taken": result.email_taken,
                "form": {"name": name, "email": email},
            },
        )
    if result.error:
        # Аккаунт создан, но письмо не ушло: отправляем человека на экран кода,
        # там есть кнопка «Отправить код снова».
        return templates.TemplateResponse(
            request=request,
            name="verify.html",
            context={
                "request": request,
                "user": None,
                "email": result.user.email,
                "error": result.error,
                "notice": None,
            },
        )
    return _verify_redirect(result.user.email, sent=True)


@router.get("/verify")
def page_verify(request: Request, email: str = "", sent: int = 0):
    return templates.TemplateResponse(
        request=request,
        name="verify.html",
        context={
            "request": request,
            "user": None,
            "email": email,
            "error": None,
            "notice": _code_sent_notice() if sent else None,
        },
    )


@router.post("/verify")
def page_verify_post(
    request: Request,
    email: str = Form(...),
    code: str = Form(...),
    service: RegistrationService = Depends(get_registration_service),
):
    user = service.confirm_registration(email, code)
    if user is None:
        return templates.TemplateResponse(
            request=request,
            name="verify.html",
            context={
                "request": request,
                "user": None,
                "email": email,
                "error": _BAD_CODE,
                "notice": None,
            },
        )
    # Подтвердил почту — уже вошёл: второй раз пароль спрашивать незачем.
    request.session["username"] = user.username
    return RedirectResponse("/", status_code=302)


@router.get("/forgot-password")
def page_forgot_password(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="forgot_password.html",
        context={"request": request, "user": None, "email": ""},
    )


@router.post("/forgot-password")
def page_forgot_password_post(
    email: str = Form(...),
    service: RegistrationService = Depends(get_registration_service),
):
    # Отвечаем одинаково независимо от того, есть ли такой аккаунт: иначе форма
    # сброса превращается в способ узнать, кто у нас зарегистрирован.
    service.request_password_reset(email)
    return RedirectResponse(f"/reset-password?email={email}&sent=1", status_code=302)


@router.get("/reset-password")
def page_reset_password(request: Request, email: str = "", sent: int = 0):
    return templates.TemplateResponse(
        request=request,
        name="reset_password.html",
        context={
            "request": request,
            "user": None,
            "email": email,
            "error": None,
            "notice": _reset_sent_notice() if sent else None,
        },
    )


@router.post("/reset-password")
def page_reset_password_post(
    request: Request,
    email: str = Form(...),
    code: str = Form(...),
    password: str = Form(...),
    service: RegistrationService = Depends(get_registration_service),
):
    error = service.reset_password(email, code, password)
    if error:
        return templates.TemplateResponse(
            request=request,
            name="reset_password.html",
            context={
                "request": request,
                "user": None,
                "email": email,
                "error": error,
                "notice": None,
            },
        )
    return RedirectResponse("/login?reset=1", status_code=302)


@router.post("/verify/resend")
def page_verify_resend(
    email: str = Form(...),
    service: RegistrationService = Depends(get_registration_service),
):
    service.resend_registration_code(email)
    return _verify_redirect(email, sent=True)
