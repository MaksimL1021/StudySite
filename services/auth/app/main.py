"""Auth service ASGI entrypoint."""

from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.routes import router as auth_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="SFC Auth Service",
        version="0.1.0",
        # When behind the gateway the service is mounted at e.g. /api.
        root_path=get_settings().root_path,
    )
    app.include_router(health_router)
    app.include_router(auth_router)
    return app


app = create_app()
