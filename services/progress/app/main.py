"""Progress service ASGI entrypoint."""

from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.routes import router as progress_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="SFC Progress Service",
        version="0.1.0",
        root_path=get_settings().root_path,
    )
    app.include_router(health_router)
    app.include_router(progress_router)
    return app


app = create_app()
