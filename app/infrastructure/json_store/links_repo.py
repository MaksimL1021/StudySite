from app.core import links_db
from app.repositories.links import LinkData, LinkRepository


class JsonLinkRepository(LinkRepository):
    def list_links(self) -> list[LinkData]:
        return [
            LinkData(
                title=item.get("title", ""),
                url=item.get("url", ""),
                link_type=item.get("type", "link"),
                category=item.get("category", "Ссылки для подготовки к ЕГЭ"),
            )
            for item in links_db.get_links()
        ]

    def create_link(self, title: str, url: str, link_type: str, category: str) -> bool:
        return links_db.add_link(title, url, link_type, category)

    def delete_link(self, index: int) -> bool:
        return links_db.delete_link(index)

    def reorder_links(self, old_index: int, new_index: int, new_order: list[int] | None = None) -> bool:
        return links_db.reorder_links(old_index, new_index, new_order)
