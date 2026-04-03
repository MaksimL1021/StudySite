"""
v1/__init__.py — Роутер API версии 1.
Объединяет все эндпоинты v1 под общим префиксом.
"""

from fastapi import APIRouter
from app.api.v1.endpoints import users, tasks, variants, links, imports

router = APIRouter(tags=["v1"])
router.include_router(users.router, prefix="/users", tags=["users"])
router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
router.include_router(variants.router, prefix="/variants", tags=["variants"])
router.include_router(links.router, prefix="/links", tags=["links"])
router.include_router(imports.router, prefix="/imports", tags=["imports"])
