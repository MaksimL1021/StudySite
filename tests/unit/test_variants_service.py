import pytest
from unittest.mock import MagicMock
from app.application.variants.services import VariantService
from app.repositories.variants import VariantRepository


@pytest.fixture
def mock_variant_repo():
    return MagicMock(spec=VariantRepository)


@pytest.fixture
def variant_service(mock_variant_repo):
    return VariantService(repository=mock_variant_repo)


def test_get_variants(variant_service, mock_variant_repo):
    mock_variant_repo.get_variants.return_value = {"tab1": []}
    variants = variant_service.get_variants()
    assert "tab1" in variants


def test_add_variant(variant_service, mock_variant_repo):
    mock_variant_repo.add_variant.return_value = True
    assert variant_service.add_variant("tab1", 0, "Test", "http://test") is True
    mock_variant_repo.add_variant.assert_called_with(
        tab_type="tab1", group_idx=0, title="Test", url="http://test", author_idx=None
    )


def test_reorder_variant(variant_service, mock_variant_repo):
    mock_variant_repo.reorder_variant.return_value = True
    assert variant_service.reorder_variant("tab1", 1, None, 0, 1) is True
    mock_variant_repo.reorder_variant.assert_called_with(
        tab_type="tab1", group_idx=1, author_idx=None, old_index=0, new_index=1
    )


def test_delete_variant(variant_service, mock_variant_repo):
    mock_variant_repo.delete_variant.return_value = True
    assert variant_service.delete_variant("tab1", 1, 0, 2) is True
    mock_variant_repo.delete_variant.assert_called_with(
        tab_type="tab1", group_idx=1, author_idx=0, index=2
    )
