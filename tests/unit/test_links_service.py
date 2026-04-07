import pytest
from unittest.mock import MagicMock
from app.application.links.services import LinkService
from app.repositories.links import LinkData, LinkRepository


@pytest.fixture
def mock_link_repo():
    return MagicMock(spec=LinkRepository)


@pytest.fixture
def link_service(mock_link_repo):
    return LinkService(repository=mock_link_repo)


def test_list_links(link_service, mock_link_repo):
    mock_link_repo.list_links.return_value = [
        LinkData(title="Google", url="https://google.com", link_type="external", category="search")
    ]
    links = link_service.list_links()
    assert len(links) == 1
    assert links[0]["title"] == "Google"
    assert links[0]["url"] == "https://google.com"


def test_create_link(link_service, mock_link_repo):
    mock_link_repo.create_link.return_value = True
    assert link_service.create_link("Local", "/local", "internal", "nav") is True
    mock_link_repo.create_link.assert_called_with(
        title="Local", url="/local", link_type="internal", category="nav"
    )


def test_delete_link(link_service, mock_link_repo):
    mock_link_repo.delete_link.return_value = True
    assert link_service.delete_link(0) is True
    mock_link_repo.delete_link.assert_called_with(0)


def test_reorder_links(link_service, mock_link_repo):
    mock_link_repo.reorder_links.return_value = True
    assert link_service.reorder_links(0, 1) is True
    mock_link_repo.reorder_links.assert_called_with(old_index=0, new_index=1, new_order=None)
