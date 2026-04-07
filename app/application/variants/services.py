from app.repositories.variants import VariantRepository


class VariantService:
    def __init__(self, repository: VariantRepository):
        self._repository = repository

    def get_variants(self) -> dict:
        return self._repository.get_variants()

    def add_variant(
        self, tab_type: str, group_idx: int, title: str, url: str, author_idx: int | None = None
    ) -> bool:
        return self._repository.add_variant(
            tab_type=tab_type,
            group_idx=group_idx,
            title=title,
            url=url,
            author_idx=author_idx,
        )

    def reorder_variant(
        self,
        tab_type: str,
        group_idx: int,
        author_idx: int | None,
        old_index: int,
        new_index: int,
    ) -> bool:
        return self._repository.reorder_variant(
            tab_type=tab_type,
            group_idx=group_idx,
            author_idx=author_idx,
            old_index=old_index,
            new_index=new_index,
        )

    def delete_variant(
        self, tab_type: str, group_idx: int, author_idx: int | None, index: int
    ) -> bool:
        return self._repository.delete_variant(
            tab_type=tab_type,
            group_idx=group_idx,
            author_idx=author_idx,
            index=index,
        )
