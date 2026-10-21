"""
main.py — Точка входа приложения.
Создаёт FastAPI-экземпляр, подключает middleware, статику и все роутеры.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.core.config import settings
from app.core.startup import check_secret_key
from app.infrastructure.db.session import init_db, reset_db_engine_cache
from app.api.v1 import router as api_v1_router
from app.api.pages import router as pages_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    reset_db_engine_cache()
    init_db()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

check_secret_key(settings)

app.add_middleware(
    SessionMiddleware,
    secret_key=settings.SECRET_KEY,
    max_age=settings.SESSION_MAX_AGE_DAYS * 24 * 60 * 60,
    same_site="lax",
    https_only=settings.SESSION_COOKIE_SECURE,
)
app.mount("/static", StaticFiles(directory="app/static"), name="static")


@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return FileResponse("app/static/img/favicon-study.png", media_type="image/png")


@app.get("/apple-touch-icon.png", include_in_schema=False)
@app.get("/apple-touch-icon-precomposed.png", include_in_schema=False)
async def apple_touch_icon():
    return FileResponse("app/static/img/apple-touch-icon-study.png", media_type="image/png")


# Page routes (HTML)
app.include_router(pages_router)

# API routes
app.include_router(api_v1_router, prefix=settings.API_V1_STR)

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
