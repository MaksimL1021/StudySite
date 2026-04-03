from dataclasses import dataclass
from typing import Protocol


@dataclass
class LinkData:
    title: str
    url: str
    link_type: str
    category: str


class LinkRepository(Protocol):
    def list_links(self) -> list[LinkData]:
        ...

    def create_link(self, title: str, url: str, link_type: str, category: str) -> bool:
        ...

    def delete_link(self, index: int) -> bool:
        ...

    def reorder_links(self, old_index: int, new_index: int, new_order: list[int] | None = None) -> bool:
        ...
