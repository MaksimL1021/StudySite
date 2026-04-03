from dataclasses import dataclass
from typing import Protocol


@dataclass
class VariantData:
    title: str
    url: str


class VariantRepository(Protocol):
    def get_variants(self) -> dict:
        ...

    def add_variant(self, tab_type: str, group_idx: int, title: str, url: str, author_idx: int | None = None) -> bool:
        ...

    def reorder_variant(
        self,
        tab_type: str,
        group_idx: int,
        author_idx: int | None,
        old_index: int,
        new_index: int,
    ) -> bool:
        ...

    def delete_variant(self, tab_type: str, group_idx: int, author_idx: int | None, index: int) -> bool:
        ...
