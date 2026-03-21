from fastapi import APIRouter, Form, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from app.core.links_db import add_link, delete_link, reorder_links

router = APIRouter()

class ReorderRequest(BaseModel):
    old_index: int
    new_index: int
    new_order: Optional[List[int]] = None

class DeleteRequest(BaseModel):
    index: int

@router.post("/delete")
async def remove_link(req: DeleteRequest):
    success = delete_link(req.index)
    if not success:
        raise HTTPException(status_code=400, detail=f"Delete failed for index {req.index}")
    return {"status": "ok"}

@router.post("/reorder")
async def reorder_link(req: ReorderRequest):
    success = reorder_links(req.old_index, req.new_index, req.new_order)
    if not success:
        raise HTTPException(status_code=400, detail="Reorder failed")
    return {"status": "ok"}

@router.post("/")
async def create_link(
    title: str = Form(...),
    url: str = Form(...),
    link_type: str = Form("link"),
    category: str = Form("Ссылки для подготовки к ЕГЭ")
):
    add_link(title, url, link_type, category)
    return {"status": "ok"}