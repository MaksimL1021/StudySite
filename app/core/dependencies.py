"""
dependencies.py — Зависимости (Dependency Injection) для FastAPI.
Извлекает текущего пользователя из сессии, проверяет авторизацию и роль.
"""

from fastapi import Request, HTTPException
from starlette.responses import RedirectResponse
from app.core.auth import get_user, UserRecord


def get_current_user(request: Request) -> UserRecord | None:
    """Get current user from session, or None."""
    username = request.session.get("username")
    if not username:
        return None
    return get_user(username)


def require_auth(request: Request) -> UserRecord:
    """Redirect to login if not authenticated."""
    user = get_current_user(request)
    if not user:
        raise HTTPException(status_code=303, headers={"Location": "/login"})
    return user


def require_admin(request: Request) -> UserRecord:
    """Redirect to login if not admin."""
    user = require_auth(request)
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступ запрещён")
    return user
