from fastapi import APIRouter, Depends, Request
from starlette.responses import RedirectResponse

from app.application.links.services import LinkService
from app.application.variants.services import VariantService
from app.core.dependencies import get_current_user
from app.web.dependencies.services import get_link_service, get_variant_service

from .common import templates


router = APIRouter()


def _build_link_view_models(raw_links: list[dict]) -> list[dict]:
    return [{**resource, "_index": index} for index, resource in enumerate(raw_links)]


@router.get("/variants")
async def page_variants(
    request: Request,
    variant_service: VariantService = Depends(get_variant_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    variants = variant_service.get_variants()
    return templates.TemplateResponse(
        request=request,
        name="variants.html",
        context={
            "request": request,
            "user": user,
            "real_variants": variants["real"],
            "yandex_variants": variants["yandex"],
            "author_variants": variants["author"],
        },
    )


@router.get("/links")
async def page_links(
    request: Request,
    category: str = "Ссылки для подготовки к ЕГЭ",
    link_service: LinkService = Depends(get_link_service),
):
    user = get_current_user(request)
    if not user:
        return RedirectResponse("/login", status_code=302)

    categories = ["Ссылки для подготовки к ЕГЭ"]
    all_links = _build_link_view_models(link_service.list_links())

    if category != "all":
        resources = [r for r in all_links if r.get("category") == category]
    else:
        resources = all_links

    return templates.TemplateResponse(
        request=request,
        name="links.html",
        context={
            "request": request,
            "user": user,
            "categories": categories,
            "resources": resources,
            "active_category": category,
        },
    )
