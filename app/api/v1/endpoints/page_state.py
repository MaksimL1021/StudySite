from datetime import datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.core.dependencies import require_auth
from app.infrastructure.db.models.user_page_state import UserPageStateOrm
from app.infrastructure.db.session import get_session_factory, init_db


router = APIRouter()


class SavePageStateRequest(BaseModel):
    path: str = Field(min_length=1, max_length=512)
    state: dict = Field(default_factory=dict)


def _normalize_path(raw_path: str) -> str:
    path = (raw_path or "").strip()
    if not path:
        return "/"
    if not path.startswith("/"):
        path = "/" + path
    return path[:512]


@router.get("/")
def get_page_state(
    path: str = Query(..., min_length=1, max_length=512),
    user=Depends(require_auth),
):
    init_db()
    normalized_path = _normalize_path(path)
    with get_session_factory()() as session:
        row = session.execute(
            select(UserPageStateOrm).where(
                UserPageStateOrm.username == user.username,
                UserPageStateOrm.page_path == normalized_path,
            )
        ).scalar_one_or_none()

    return {
        "path": normalized_path,
        "state": row.state if row else {},
    }


@router.put("/")
def save_page_state(
    payload: SavePageStateRequest,
    user=Depends(require_auth),
):
    init_db()
    normalized_path = _normalize_path(payload.path)
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with get_session_factory()() as session:
        row = session.execute(
            select(UserPageStateOrm).where(
                UserPageStateOrm.username == user.username,
                UserPageStateOrm.page_path == normalized_path,
            )
        ).scalar_one_or_none()

        if row is None:
            session.add(
                UserPageStateOrm(
                    username=user.username,
                    page_path=normalized_path,
                    state=payload.state or {},
                    updated_at=now,
                )
            )
        else:
            row.state = payload.state or {}
            row.updated_at = now

        session.commit()

    return {"ok": True}


@router.delete("/")
def clear_page_state(
    path: str = Query(..., min_length=1, max_length=512),
    user=Depends(require_auth),
):
    init_db()
    normalized_path = _normalize_path(path)

    with get_session_factory()() as session:
        row = session.execute(
            select(UserPageStateOrm).where(
                UserPageStateOrm.username == user.username,
                UserPageStateOrm.page_path == normalized_path,
            )
        ).scalar_one_or_none()
        if row is not None:
            session.delete(row)
            session.commit()

    return {"ok": True}
