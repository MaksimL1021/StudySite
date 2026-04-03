from app.core import variants_db
from app.repositories.variants import VariantRepository


class JsonVariantRepository(VariantRepository):
    def get_variants(self) -> dict:
        return variants_db.get_variants()

    def add_variant(self, tab_type: str, group_idx: int, title: str, url: str, author_idx: int | None = None) -> bool:
        return variants_db.add_variant(tab_type, group_idx, title, url, author_idx)

    def reorder_variant(
        self,
        tab_type: str,
        group_idx: int,
        author_idx: int | None,
        old_index: int,
        new_index: int,
    ) -> bool:
        return variants_db.reorder_variants(tab_type, group_idx, author_idx, old_index, new_index)

    def delete_variant(self, tab_type: str, group_idx: int, author_idx: int | None, index: int) -> bool:
        return variants_db.delete_variant(tab_type, group_idx, author_idx, index)
