from sqlalchemy import select

from app.infrastructure.db.models.link import LinkOrm
from app.infrastructure.db.session import get_session_factory
from app.repositories.links import LinkData, LinkRepository


class DbLinkRepository(LinkRepository):
    @staticmethod
    def _session_factory():
        return get_session_factory()

    def list_links(self) -> list[LinkData]:
        with self._session_factory()() as session:
            rows = (
                session.execute(select(LinkOrm).order_by(LinkOrm.order_index, LinkOrm.id))
                .scalars()
                .all()
            )
            return [
                LinkData(
                    title=item.title,
                    url=item.url,
                    link_type=item.link_type,
                    category=item.category,
                )
                for item in rows
            ]

    def create_link(self, title: str, url: str, link_type: str, category: str) -> bool:
        with self._session_factory()() as session:
            total = (
                session.execute(select(LinkOrm).order_by(LinkOrm.order_index, LinkOrm.id))
                .scalars()
                .all()
            )
            row = LinkOrm(
                title=title,
                url=url,
                link_type=link_type,
                category=category,
                order_index=len(total) + 1,
            )
            session.add(row)
            session.commit()
            return True

    def delete_link(self, index: int) -> bool:
        with self._session_factory()() as session:
            rows = (
                session.execute(select(LinkOrm).order_by(LinkOrm.order_index, LinkOrm.id))
                .scalars()
                .all()
            )
            if index < 0 or index >= len(rows):
                return False

            target = rows.pop(index)
            session.delete(target)
            for idx, item in enumerate(rows, start=1):
                item.order_index = idx
            session.commit()
            return True

    def reorder_links(
        self, old_index: int, new_index: int, new_order: list[int] | None = None
    ) -> bool:
        with self._session_factory()() as session:
            rows = (
                session.execute(select(LinkOrm).order_by(LinkOrm.order_index, LinkOrm.id))
                .scalars()
                .all()
            )
            if not rows:
                return True

            if new_order is not None:
                if any(idx < 0 or idx >= len(rows) for idx in new_order):
                    return False
                original_positions = sorted(new_order)
                items = [rows[i] for i in new_order]
                for pos, item in zip(original_positions, items):
                    rows[pos] = item
            elif 0 <= old_index < len(rows) and 0 <= new_index < len(rows):
                item = rows.pop(old_index)
                rows.insert(new_index, item)
            else:
                return False

            for idx, item in enumerate(rows, start=1):
                item.order_index = idx
            session.commit()
            return True
