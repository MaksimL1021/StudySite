from pathlib import Path

from app.core.config import settings
from app.infrastructure.db.repositories.links_repo import DbLinkRepository
from app.infrastructure.db.repositories.variants_repo import DbVariantRepository
from app.infrastructure.db.session import init_db, reset_db_engine_cache


def test_db_links_repo_crud_and_reorder(tmp_path: Path) -> None:
    db_file = tmp_path / "test_links_variants.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbLinkRepository()

        assert repo.list_links() == []

        assert repo.create_link("A", "https://a.example", "link", "cat") is True
        assert repo.create_link("B", "https://b.example", "link", "cat") is True

        links = repo.list_links()
        assert [item.title for item in links] == ["A", "B"]

        assert repo.reorder_links(0, 1) is True
        links = repo.list_links()
        assert [item.title for item in links] == ["B", "A"]

        assert repo.delete_link(0) is True
        links = repo.list_links()
        assert [item.title for item in links] == ["A"]
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_db_variants_repo_seed_and_mutation(tmp_path: Path) -> None:
    db_file = tmp_path / "test_variants_only.db"
    previous_url = settings.DATABASE_URL

    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()

    try:
        repo = DbVariantRepository()

        initial = repo.get_variants()
        real_group = initial["real"][0]["variants"]
        initial_count = len(real_group)
        assert initial_count > 0

        assert repo.add_variant("real", 0, "DB variant", "https://db.example", None) is True
        after_add = repo.get_variants()["real"][0]["variants"]
        assert len(after_add) == initial_count + 1

        # Newly added variant is at the end by default.
        assert after_add[-1]["title"] == "DB variant"

        # Move the new item to first position, then delete it back.
        assert repo.reorder_variant("real", 0, None, initial_count, 0) is True
        after_reorder = repo.get_variants()["real"][0]["variants"]
        assert after_reorder[0]["title"] == "DB variant"

        assert repo.delete_variant("real", 0, None, 0) is True
        after_delete = repo.get_variants()["real"][0]["variants"]
        assert len(after_delete) == initial_count

        # Author tab requires explicit author_idx.
        assert repo.reorder_variant("author", 0, None, 0, 1) is False
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()
