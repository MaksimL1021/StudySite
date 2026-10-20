"""Modular HTML pages router composition."""

from fastapi import APIRouter

from .admin import router as admin_router
from .home_auth import router as home_auth_router
from .numbers import router as numbers_router
from .profile import router as profile_router
from .registration import router as registration_router
from .resources import router as resources_router


router = APIRouter()
router.include_router(home_auth_router)
router.include_router(registration_router)
router.include_router(profile_router)
router.include_router(numbers_router)
router.include_router(resources_router)
router.include_router(admin_router)
