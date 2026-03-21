from fastapi import APIRouter, Form, HTTPException, Depends
from app.core.variants_db import add_variant, reorder_variants, delete_variant
from pydantic import BaseModel

router = APIRouter()

class ReorderRequest(BaseModel):
    tab_type: str
    group_idx: int
    author_idx: int = -1
    old_index: int
    new_index: int

class DeleteRequest(BaseModel):
    tab_type: str
    group_idx: int
    author_idx: int = -1
    index: int

@router.post("/delete")
async def remove_variant(req: DeleteRequest):
    try:
        a_idx = req.author_idx
        success = delete_variant(req.tab_type, req.group_idx, a_idx, req.index)
        if not success:
            raise HTTPException(status_code=400, detail="Delete failed")
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reorder")
async def reorder_variant(req: ReorderRequest):
    try:
        a_idx = req.author_idx
        success = reorder_variants(req.tab_type, req.group_idx, a_idx, req.old_index, req.new_index)
        if not success:
            raise HTTPException(status_code=400, detail="Reorder failed")
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/")
async def create_variant(
    tab_type: str = Form(...),
    group_idx: int = Form(...),
    title: str = Form(...),
    url: str = Form(...),
    author_idx: int = Form(-1)
):
    try:
        a_idx = None if author_idx == -1 else author_idx
        add_variant(tab_type, group_idx, title, url, a_idx)
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
