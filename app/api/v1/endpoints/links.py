from fastapi import APIRouter, Form, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from app.application.links.services import LinkService
from app.core.dependencies import require_admin
from app.web.dependencies.services import get_link_service

router = APIRouter()


class ReorderRequest(BaseModel):
    old_index: int
    new_index: int
    new_order: Optional[List[int]] = None


class DeleteRequest(BaseModel):
    index: int


@router.post("/delete")
async def remove_link(
    req: DeleteRequest,
    admin=Depends(require_admin),
    link_service: LinkService = Depends(get_link_service),
):
    success = link_service.delete_link(req.index)
    if not success:
        raise HTTPException(status_code=400, detail=f"Delete failed for index {req.index}")
    return {"status": "ok"}


@router.post("/reorder")
async def reorder_link(
    req: ReorderRequest,
    admin=Depends(require_admin),
    link_service: LinkService = Depends(get_link_service),
):
    success = link_service.reorder_links(req.old_index, req.new_index, req.new_order)
    if not success:
        raise HTTPException(status_code=400, detail="Reorder failed")
    return {"status": "ok"}


@router.post("/")
async def create_link(
    title: str = Form(...),
    url: str = Form(...),
    link_type: str = Form("link"),
    category: str = Form("Ссылки для подготовки к ЕГЭ"),
    admin=Depends(require_admin),
    link_service: LinkService = Depends(get_link_service),
):
    link_service.create_link(title, url, link_type, category)
    return {"status": "ok"}
