from app.repositories.links import LinkRepository


class LinkService:
    def __init__(self, repository: LinkRepository):
        self._repository = repository

    def list_links(self) -> list[dict]:
        links = self._repository.list_links()
        return [
            {
                "title": item.title,
                "url": item.url,
                "type": item.link_type,
                "category": item.category,
            }
            for item in links
        ]

    def create_link(self, title: str, url: str, link_type: str, category: str) -> bool:
        return self._repository.create_link(
            title=title, url=url, link_type=link_type, category=category
        )

    def delete_link(self, index: int) -> bool:
        return self._repository.delete_link(index)

    def reorder_links(
        self, old_index: int, new_index: int, new_order: list[int] | None = None
    ) -> bool:
        return self._repository.reorder_links(
            old_index=old_index, new_index=new_index, new_order=new_order
        )
