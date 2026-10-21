"""Страница профиля: имя и смена почты по коду на новый адрес.

Обработчики синхронные (`def`): внутри отправка письма по SMTP, и FastAPI
уводит такие обработчики в пул потоков сам.
"""

from fastapi import APIRouter, Depends, Form, Request
from starlette.responses import RedirectResponse

from app.application.auth.rate_limit import (
    CODE_REQUEST_IDENTITY,
    CODE_REQUEST_IP,
    CODE_SUBMIT_IP,
)
from app.application.users.profile import ProfileService
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import client_ip
from app.infrastructure.email.templates import plural_minutes
from app.web.dependencies.services import get_profile_service

from .common import templates
from .guards import check_form, require_mailer


router = APIRouter()


def _render(
    request: Request,
    user,
    service: ProfileService,
    name_error: str = "",
    email_error: str = "",
    code_error: str = "",
    notice: str = "",
    status_code: int = 200,
):
    return templates.TemplateResponse(
        request=request,
        name="profile.html",
        status_code=status_code,
        context={
            "request": request,
            "user": user,
            "pending_email": service.pending_email(user.username),
            "code_ttl": plural_minutes(settings.EMAIL_CHANGE_TTL_MINUTES),
            "name_error": name_error,
            "email_error": email_error,
            "code_error": code_error,
            "notice": notice,
        },
    )


@router.get("/profile")
def page_profile(
    request: Request,
    saved: str = "",
    service: ProfileService = Depends(get_profile_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    notices = {
        "name": "Имя сохранено.",
        "email": "Почта обновлена.",
        "code": "Код отправлен на новый адрес.",
    }
    return _render(request, user, service, notice=notices.get(saved, ""))


@router.post("/profile/name")
def page_profile_name(
    request: Request,
    name: str = Form(...),
    csrf_token: str = Form(""),
    service: ProfileService = Depends(get_profile_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    guard = check_form(request, csrf_token)
    if guard.blocked:
        return _render(
            request, user, service, name_error=guard.message, status_code=guard.status_code
        )
    error = service.rename(user.username, name)
    if error:
        return _render(request, user, service, name_error=error)
    return RedirectResponse("/profile?saved=name", status_code=302)


@router.post("/profile/email", dependencies=[Depends(require_mailer)])
def page_profile_email(
    request: Request,
    email: str = Form(...),
    csrf_token: str = Form(""),
    service: ProfileService = Depends(get_profile_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    # Запрос кода шлёт письмо, поэтому лимит считается и по аккаунту, а не
    # только по адресу: иначе формой профиля можно засыпать чужой ящик.
    guard = check_form(
        request,
        csrf_token,
        (CODE_REQUEST_IP, client_ip(request)),
        (CODE_REQUEST_IDENTITY, user.username),
    )
    if guard.blocked:
        return _render(
            request, user, service, email_error=guard.message, status_code=guard.status_code
        )
    error = service.request_email_change(user.username, email)
    if error:
        return _render(request, user, service, email_error=error)
    return RedirectResponse("/profile?saved=code", status_code=302)


@router.post("/profile/email/confirm", dependencies=[Depends(require_mailer)])
def page_profile_email_confirm(
    request: Request,
    code: str = Form(...),
    csrf_token: str = Form(""),
    service: ProfileService = Depends(get_profile_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)
    guard = check_form(request, csrf_token, (CODE_SUBMIT_IP, client_ip(request)))
    if guard.blocked:
        return _render(
            request, user, service, code_error=guard.message, status_code=guard.status_code
        )
    error = service.confirm_email_change(user.username, code)
    if error:
        return _render(request, user, service, code_error=error)
    return RedirectResponse("/profile?saved=email", status_code=302)
