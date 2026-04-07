from sqlalchemy import and_, select

from app.application.variants.seed_data import AUTHOR_VARIANTS, REAL_VARIANTS, YANDEX_VARIANTS
from app.infrastructure.db.models.variant import VariantOrm
from app.infrastructure.db.session import get_session_factory
from app.repositories.variants import VariantRepository


def _base_variants_tree() -> dict:
    return {
        "real": [{"group_title": group["group_title"], "variants": []} for group in REAL_VARIANTS],
        "yandex": [
            {"group_title": group["group_title"], "variants": []} for group in YANDEX_VARIANTS
        ],
        "author": [
            {
                "year": year_block["year"],
                "authors": [
                    {"author_name": author["author_name"], "variants": []}
                    for author in year_block["authors"]
                ],
            }
            for year_block in AUTHOR_VARIANTS
        ],
    }


class DbVariantRepository(VariantRepository):
    @staticmethod
    def _session_factory():
        return get_session_factory()

    def _ensure_seed(self, session) -> None:
        any_row = session.execute(select(VariantOrm.id).limit(1)).scalar_one_or_none()
        if any_row is not None:
            return

        seed_rows: list[VariantOrm] = []

        for group_idx, group in enumerate(REAL_VARIANTS):
            for order, item in enumerate(group.get("variants", []), start=1):
                seed_rows.append(
                    VariantOrm(
                        tab_type="real",
                        group_idx=group_idx,
                        author_idx=None,
                        order_index=order,
                        title=item.get("title", ""),
                        url=item.get("url", ""),
                    )
                )

        for group_idx, group in enumerate(YANDEX_VARIANTS):
            for order, item in enumerate(group.get("variants", []), start=1):
                seed_rows.append(
                    VariantOrm(
                        tab_type="yandex",
                        group_idx=group_idx,
                        author_idx=None,
                        order_index=order,
                        title=item.get("title", ""),
                        url=item.get("url", ""),
                    )
                )

        for group_idx, year_block in enumerate(AUTHOR_VARIANTS):
            for author_idx, author in enumerate(year_block.get("authors", [])):
                for order, item in enumerate(author.get("variants", []), start=1):
                    seed_rows.append(
                        VariantOrm(
                            tab_type="author",
                            group_idx=group_idx,
                            author_idx=author_idx,
                            order_index=order,
                            title=item.get("title", ""),
                            url=item.get("url", ""),
                        )
                    )

        session.add_all(seed_rows)
        session.commit()

    @staticmethod
    def _scope_filter(tab_type: str, group_idx: int, author_idx: int | None):
        if tab_type in {"real", "yandex"}:
            return and_(
                VariantOrm.tab_type == tab_type,
                VariantOrm.group_idx == group_idx,
                VariantOrm.author_idx.is_(None),
            )

        return and_(
            VariantOrm.tab_type == "author",
            VariantOrm.group_idx == group_idx,
            VariantOrm.author_idx == author_idx,
        )

    def get_variants(self) -> dict:
        with self._session_factory()() as session:
            self._ensure_seed(session)
            rows = (
                session.execute(
                    select(VariantOrm).order_by(
                        VariantOrm.tab_type,
                        VariantOrm.group_idx,
                        VariantOrm.author_idx,
                        VariantOrm.order_index,
                        VariantOrm.id,
                    )
                )
                .scalars()
                .all()
            )

            data = _base_variants_tree()
            for row in rows:
                item = {"title": row.title, "url": row.url}
                if row.tab_type in {"real", "yandex"}:
                    if 0 <= row.group_idx < len(data[row.tab_type]):
                        data[row.tab_type][row.group_idx]["variants"].append(item)
                elif row.tab_type == "author":
                    if 0 <= row.group_idx < len(data["author"]):
                        authors = data["author"][row.group_idx].get("authors", [])
                        if row.author_idx is not None and 0 <= row.author_idx < len(authors):
                            authors[row.author_idx]["variants"].append(item)

            return data

    def add_variant(
        self, tab_type: str, group_idx: int, title: str, url: str, author_idx: int | None = None
    ) -> bool:
        with self._session_factory()() as session:
            self._ensure_seed(session)
            scope = self._scope_filter(tab_type, group_idx, author_idx)
            existing = session.execute(select(VariantOrm).where(scope)).scalars().all()
            row = VariantOrm(
                tab_type="author" if tab_type == "author" else tab_type,
                group_idx=group_idx,
                author_idx=author_idx if tab_type == "author" else None,
                order_index=len(existing) + 1,
                title=title,
                url=url,
            )
            session.add(row)
            session.commit()
            return True

    def reorder_variant(
        self,
        tab_type: str,
        group_idx: int,
        author_idx: int | None,
        old_index: int,
        new_index: int,
    ) -> bool:
        if tab_type == "author" and (author_idx is None or author_idx == -1):
            return False

        with self._session_factory()() as session:
            self._ensure_seed(session)
            scope = self._scope_filter(tab_type, group_idx, author_idx)
            rows = (
                session.execute(
                    select(VariantOrm).where(scope).order_by(VariantOrm.order_index, VariantOrm.id)
                )
                .scalars()
                .all()
            )

            if not (0 <= old_index < len(rows) and 0 <= new_index <= len(rows)):
                return False

            item = rows.pop(old_index)
            rows.insert(new_index, item)
            for idx, row in enumerate(rows, start=1):
                row.order_index = idx

            session.commit()
            return True

    def delete_variant(
        self, tab_type: str, group_idx: int, author_idx: int | None, index: int
    ) -> bool:
        if tab_type == "author" and (author_idx is None or author_idx == -1):
            return False

        with self._session_factory()() as session:
            self._ensure_seed(session)
            scope = self._scope_filter(tab_type, group_idx, author_idx)
            rows = (
                session.execute(
                    select(VariantOrm).where(scope).order_by(VariantOrm.order_index, VariantOrm.id)
                )
                .scalars()
                .all()
            )

            if index < 0 or index >= len(rows):
                return False

            target = rows.pop(index)
            session.delete(target)
            for idx, row in enumerate(rows, start=1):
                row.order_index = idx

            session.commit()
            return True
