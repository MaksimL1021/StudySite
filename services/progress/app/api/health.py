"""Liveness / readiness endpoint used by monitoring and deploy checks."""

from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import SessionDep

router = APIRouter(tags=["health"])


@router.get("/health")
async def health(session: SessionDep) -> dict[str, str]:
    """Return ok when the service is up and the database is reachable."""
    await session.execute(text("SELECT 1"))
    return {"status": "ok"}
