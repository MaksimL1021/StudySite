"""Страницы саморегистрации: заведение аккаунта и подтверждение почты кодом.

Обработчики объявлены обычными `def`, а не `async def`: внутри синхронная
отправка письма по SMTP, и FastAPI уводит такие обработчики в пул потоков сам,
то есть цикл событий на время отправки не стоит.
"""

from fastapi import APIRouter, Depends, Form, Request
from starlette.responses import RedirectResponse

from app.application.auth.rate_limit import (
    CODE_REQUEST_IDENTITY,
    CODE_REQUEST_IP,
    CODE_SUBMIT_IP,
    REGISTER_IP,
)
from app.application.auth.registration import RegistrationService
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.infrastructure.email.templates import plural_minutes
from app.core.security import client_ip
from app.web.dependencies.services import get_registration_service

from .common import templates
from .guards import check_form, require_mailer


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


def _verify_page(request: Request, email: str, error: str = "", status_code: int = 200):
    return templates.TemplateResponse(
        request=request,
        name="verify.html",
        status_code=status_code,
        context={
            "request": request,
            "user": None,
            "email": email,
            "error": error or None,
            "notice": None,
        },
    )


def _reset_page(request: Request, email: str, error: str = "", status_code: int = 200):
    return templates.TemplateResponse(
        request=request,
        name="reset_password.html",
        status_code=status_code,
        context={
            "request": request,
            "user": None,
            "email": email,
            "error": error or None,
            "notice": None,
        },
    )


def _verify_redirect(email: str, sent: bool = False) -> RedirectResponse:
    suffix = "&sent=1" if sent else ""
    return RedirectResponse(f"/verify?email={email}{suffix}", status_code=302)


@router.get("/register", dependencies=[Depends(require_mailer)])
def page_register(request: Request):
    if get_current_user(request):
        return RedirectResponse("/", status_code=302)
    return templates.TemplateResponse(
        request=request,
        name="register.html",
        context={"request": request, "user": None, "error": None, "form": {}},
    )


@router.post("/register", dependencies=[Depends(require_mailer)])
def page_register_post(
    request: Request,
    name: str = Form(""),
    email: str = Form(...),
    password: str = Form(...),
    csrf_token: str = Form(""),
    service: RegistrationService = Depends(get_registration_service),
):
    guard = check_form(request, csrf_token, (REGISTER_IP, client_ip(request)))
    if guard.blocked:
        return templates.TemplateResponse(
            request=request,
            name="register.html",
            status_code=guard.status_code,
            context={
                "request": request,
                "user": None,
                "error": guard.message,
                "form": {"name": name, "email": email},
            },
        )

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


@router.get("/verify", dependencies=[Depends(require_mailer)])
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


@router.post("/verify", dependencies=[Depends(require_mailer)])
def page_verify_post(
    request: Request,
    email: str = Form(...),
    code: str = Form(...),
    csrf_token: str = Form(""),
    service: RegistrationService = Depends(get_registration_service),
):
    guard = check_form(request, csrf_token, (CODE_SUBMIT_IP, client_ip(request)))
    if guard.blocked:
        return _verify_page(request, email, error=guard.message, status_code=guard.status_code)

    user = service.confirm_registration(email, code)
    if user is None:
        return _verify_page(request, email, error=_BAD_CODE)
    # Подтвердил почту — уже вошёл: второй раз пароль спрашивать незачем.
    request.session["username"] = user.username
    return RedirectResponse("/", status_code=302)


@router.get("/forgot-password", dependencies=[Depends(require_mailer)])
def page_forgot_password(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="forgot_password.html",
        context={"request": request, "user": None, "email": ""},
    )


@router.post("/forgot-password", dependencies=[Depends(require_mailer)])
def page_forgot_password_post(
    request: Request,
    email: str = Form(...),
    csrf_token: str = Form(""),
    service: RegistrationService = Depends(get_registration_service),
):
    guard = check_form(
        request,
        csrf_token,
        (CODE_REQUEST_IP, client_ip(request)),
        (CODE_REQUEST_IDENTITY, email),
    )
    if guard.blocked:
        return templates.TemplateResponse(
            request=request,
            name="forgot_password.html",
            status_code=guard.status_code,
            context={"request": request, "user": None, "email": email, "error": guard.message},
        )

    # Отвечаем одинаково независимо от того, есть ли такой аккаунт: иначе форма
    # сброса превращается в способ узнать, кто у нас зарегистрирован.
    service.request_password_reset(email)
    return RedirectResponse(f"/reset-password?email={email}&sent=1", status_code=302)


@router.get("/reset-password", dependencies=[Depends(require_mailer)])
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


@router.post("/reset-password", dependencies=[Depends(require_mailer)])
def page_reset_password_post(
    request: Request,
    email: str = Form(...),
    code: str = Form(...),
    password: str = Form(...),
    csrf_token: str = Form(""),
    service: RegistrationService = Depends(get_registration_service),
):
    guard = check_form(request, csrf_token, (CODE_SUBMIT_IP, client_ip(request)))
    if guard.blocked:
        return _reset_page(request, email, error=guard.message, status_code=guard.status_code)

    error = service.reset_password(email, code, password)
    if error:
        return _reset_page(request, email, error=error)
    return RedirectResponse("/login?reset=1", status_code=302)


@router.post("/verify/resend", dependencies=[Depends(require_mailer)])
def page_verify_resend(
    request: Request,
    email: str = Form(...),
    csrf_token: str = Form(""),
    service: RegistrationService = Depends(get_registration_service),
):
    guard = check_form(
        request,
        csrf_token,
        (CODE_REQUEST_IP, client_ip(request)),
        (CODE_REQUEST_IDENTITY, email),
    )
    if guard.blocked:
        return _verify_page(request, email, error=guard.message, status_code=guard.status_code)

    service.resend_registration_code(email)
    return _verify_redirect(email, sent=True)
