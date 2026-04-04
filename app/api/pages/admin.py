from fastapi import APIRouter, Request
from starlette.responses import RedirectResponse

from app.core.auth import list_users
from app.core.dependencies import get_current_user

from .common import templates


router = APIRouter()


@router.get("/admin")
async def page_admin(request: Request):
    user = get_current_user(request)
    if not user or user.role != "admin":
        return RedirectResponse("/login", status_code=302)

    users = list_users()
    return templates.TemplateResponse(
        request=request,
        name="admin.html",
        context={"request": request, "user": user, "users": users},
    )
