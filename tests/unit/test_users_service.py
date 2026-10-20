import pytest
from unittest.mock import MagicMock
from app.application.users.services import UserService
from app.core.passwords import hash_password_legacy, verify_password
from app.repositories.users import UserData, UserRepository


@pytest.fixture
def mock_user_repo():
    return MagicMock(spec=UserRepository)


@pytest.fixture
def user_service(mock_user_repo):
    return UserService(repository=mock_user_repo)


def test_hash_password_is_bcrypt_and_verifies():
    hashed = UserService.hash_password("admin")

    assert hashed.startswith("$2")
    assert verify_password("admin", hashed)
    assert not verify_password("wrong", hashed)


def test_authenticate_accepts_legacy_sha256_and_rehashes(user_service, mock_user_repo):
    legacy = hash_password_legacy("password123")
    mock_user_repo.get_user.return_value = UserData(
        username="old_user",
        password_hash=legacy,
        role="user",
        name="",
        created_by="",
        created_at="",
    )
    mock_user_repo.set_password_hash.return_value = True

    user = user_service.authenticate("old_user", "password123")

    assert user is not None
    mock_user_repo.set_password_hash.assert_called_once()
    stored = mock_user_repo.set_password_hash.call_args[0][1]
    assert stored.startswith("$2")
    assert user.password_hash == stored


def test_authenticate_by_email(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = None
    mock_user_repo.get_by_email.return_value = UserData(
        username="student@mail.ru",
        password_hash=UserService.hash_password("password123"),
        role="user",
        name="",
        created_by="",
        created_at="",
        email="student@mail.ru",
    )

    user = user_service.authenticate("student@mail.ru", "password123")

    assert user is not None
    mock_user_repo.get_by_email.assert_called_once_with("student@mail.ru")


def test_ensure_default_admin_creates_admin_if_not_exists(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = None
    user_service._ensure_default_admin()

    mock_user_repo.create_user.assert_called_once()
    called_data = mock_user_repo.create_user.call_args[0][0]
    assert called_data.username == "admin"
    assert called_data.role == "admin"


def test_ensure_default_admin_skips_if_exists(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = UserData(
        username="admin", password_hash="hash", role="admin", name="", created_by="", created_at=""
    )
    user_service._ensure_default_admin()

    mock_user_repo.create_user.assert_not_called()


def test_authenticate_success(user_service, mock_user_repo):
    mock_user_repo.get_user.side_effect = lambda u: (
        UserData(
            username=u,
            password_hash=UserService.hash_password("password123"),
            role="user",
            name="",
            created_by="",
            created_at="",
        )
        if u == "test_user"
        else None
    )

    user = user_service.authenticate("test_user", "password123")
    assert user is not None
    assert user.username == "test_user"


def test_authenticate_fail_wrong_password(user_service, mock_user_repo):
    mock_user_repo.get_user.side_effect = lambda u: (
        UserData(
            username=u,
            password_hash=UserService.hash_password("password123"),
            role="user",
            name="",
            created_by="",
            created_at="",
        )
        if u == "test_user"
        else None
    )

    user = user_service.authenticate("test_user", "wrongpassword")
    assert user is None


def test_create_user_success(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = None
    mock_user_repo.create_user.return_value = UserData(
        username="new", password_hash="h", role="user", name="", created_by="", created_at=""
    )

    result = user_service.create_user("new", "pass")

    assert result is not None
    mock_user_repo.create_user.assert_called()


def test_delete_user_admin_fail(user_service, mock_user_repo):
    assert user_service.delete_user("admin") is False


def test_delete_user_ownership_fail(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = UserData(
        username="u1", password_hash="h", role="user", created_by="admin_1", name="", created_at=""
    )
    # requester represents someone else
    assert user_service.delete_user("u1", requester="admin_2") is False


def test_delete_user_success(user_service, mock_user_repo):
    mock_user_repo.get_user.return_value = UserData(
        username="u1", password_hash="h", role="user", created_by="admin_1", name="", created_at=""
    )
    mock_user_repo.delete_user.return_value = True

    assert user_service.delete_user("u1", requester="admin_1") is True
