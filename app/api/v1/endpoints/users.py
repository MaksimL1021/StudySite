"""
users.py — API эндпоинты для управления пользователями.
Создание, удаление, список — доступно только администратору.
"""

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.core.auth import create_user, delete_user, list_users
from app.core.dependencies import require_admin

router = APIRouter()


class CreateUserRequest(BaseModel):
    username: str
    password: str
    name: str = ""
    role: str = "user"


@router.get("/")
async def api_list_users(request: Request, admin=Depends(require_admin)):
    users = list_users()
    return [
        {
            "username": u.username,
            "name": u.name,
            "role": u.role,
            "email": u.email,
            "email_verified": u.email_verified,
        }
        for u in users
    ]


@router.post("/")
async def api_create_user(body: CreateUserRequest, request: Request, admin=Depends(require_admin)):
    if body.role not in ("user", "admin"):
        raise HTTPException(status_code=400, detail="Role must be 'user' or 'admin'")
    # Логин вида «почта» заводим и как почту: иначе такой ученик не сможет ни
    # сбросить пароль, ни сменить адрес. Подтверждать её некому и нечем, поэтому
    # аккаунт от админа сразу считается подтверждённым.
    email = body.username.strip().lower() if "@" in body.username else ""
    user = create_user(
        body.username,
        body.password,
        body.name,
        body.role,
        created_by=admin.username,
        email=email,
        email_verified=True,
    )
    if not user:
        raise HTTPException(status_code=409, detail="Пользователь уже существует")
    return {
        "username": user.username,
        "name": user.name,
        "role": user.role,
        "email": user.email,
        "email_verified": user.email_verified,
    }


@router.delete("/{username}")
async def api_delete_user(username: str, request: Request, admin=Depends(require_admin)):
    ok = delete_user(username, requester=admin.username)
    if not ok:
        raise HTTPException(status_code=400, detail="Вы не можете удалить этого пользователя")
    return {"ok": True}
