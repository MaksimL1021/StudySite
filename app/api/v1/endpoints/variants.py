from fastapi import APIRouter, Form, HTTPException, Depends
from app.application.variants.services import VariantService
from app.core.dependencies import require_admin
from app.web.dependencies.services import get_variant_service
from pydantic import BaseModel

router = APIRouter()


def _normalize_author_idx(author_idx: int | None) -> int | None:
    if author_idx in (None, -1):
        return None
    return author_idx


class ReorderRequest(BaseModel):
    tab_type: str
    group_idx: int
    author_idx: int | None = None
    old_index: int
    new_index: int


class DeleteRequest(BaseModel):
    tab_type: str
    group_idx: int
    author_idx: int | None = None
    index: int


@router.post("/delete")
async def remove_variant(
    req: DeleteRequest,
    admin=Depends(require_admin),
    variant_service: VariantService = Depends(get_variant_service),
):
    try:
        a_idx = _normalize_author_idx(req.author_idx)
        success = variant_service.delete_variant(req.tab_type, req.group_idx, a_idx, req.index)
        if not success:
            raise HTTPException(status_code=400, detail="Delete failed")
        return {"status": "ok"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reorder")
async def reorder_variant(
    req: ReorderRequest,
    admin=Depends(require_admin),
    variant_service: VariantService = Depends(get_variant_service),
):
    try:
        a_idx = _normalize_author_idx(req.author_idx)
        success = variant_service.reorder_variant(
            req.tab_type, req.group_idx, a_idx, req.old_index, req.new_index
        )
        if not success:
            raise HTTPException(status_code=400, detail="Reorder failed")
        return {"status": "ok"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
async def create_variant(
    tab_type: str = Form(...),
    group_idx: int = Form(...),
    title: str = Form(...),
    url: str = Form(...),
    author_idx: int | None = Form(None),
    admin=Depends(require_admin),
    variant_service: VariantService = Depends(get_variant_service),
):
    try:
        a_idx = _normalize_author_idx(author_idx)
        variant_service.add_variant(tab_type, group_idx, title, url, a_idx)
        return {"status": "ok"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
