"""Unit tests for UserService using in-memory collaborators (no DB/Redis/MinIO)."""

import uuid
from datetime import UTC, datetime

import pytest
from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    InvalidEmailChangeCodeError,
    SameEmailError,
)
from app.core.tokens import PendingEmailChange, generate_code
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.user import UserService

from sfc_schemas.user import UserRole


class InMemoryUserRepository(UserRepository):
    """UserRepository backed by a dict so service logic is testable without a DB."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.users: dict[uuid.UUID, User] = {}

    def add(self, *, email: str, full_name: str = "Ann") -> User:
        user = User(
            id=uuid.uuid4(),
            email=email,
            full_name=full_name,
            role=UserRole.STUDENT,
            is_active=True,
            is_verified=True,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    async def get_by_email(self, email: str) -> User | None:
        return next((u for u in self.users.values() if u.email == email), None)

    async def update_full_name(self, user: User, full_name: str) -> User:
        user.full_name = full_name
        return user

    async def update_email(self, user: User, email: str) -> User:
        user.email = email
        return user


class FakeCodeStore:
    """In-memory email-change code store, exposing the last code issued."""

    def __init__(self) -> None:
        self._store: dict[uuid.UUID, tuple[str, PendingEmailChange]] = {}
        self.last_code: str | None = None

    async def issue(self, change: PendingEmailChange, ttl_seconds: int) -> str:
        code = generate_code()
        self._store[change.user_id] = (code, change)
        self.last_code = code
        return code

    async def verify(self, user_id: uuid.UUID, code: str) -> PendingEmailChange | None:
        entry = self._store.get(user_id)
        if entry is None or entry[0] != code:
            return None
        del self._store[user_id]
        return entry[1]


class FakeNotifier:
    """Records verification emails instead of sending them."""

    def __init__(self) -> None:
        self.sent: list[tuple[str, str]] = []

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        self.sent.append((email, code))


@pytest.fixture
def repo() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def codes() -> FakeCodeStore:
    return FakeCodeStore()


@pytest.fixture
def notifier() -> FakeNotifier:
    return FakeNotifier()


@pytest.fixture
def service(
    repo: InMemoryUserRepository,
    settings: Settings,
    codes: FakeCodeStore,
    notifier: FakeNotifier,
) -> UserService:
    return UserService(repo, settings, codes, notifier)


async def test_update_name(service: UserService, repo: InMemoryUserRepository) -> None:
    user = repo.add(email="ann@example.com")
    updated = await service.update_name(user, "New Name")
    assert updated.full_name == "New Name"


async def test_email_change_rejects_same_email(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    with pytest.raises(SameEmailError):
        await service.request_email_change(user, "ann@example.com")


async def test_email_change_rejects_taken_email(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    repo.add(email="taken@example.com")
    with pytest.raises(EmailAlreadyExistsError):
        await service.request_email_change(user, "taken@example.com")


async def test_email_change_sends_code_to_new_address(
    service: UserService, repo: InMemoryUserRepository, notifier: FakeNotifier
) -> None:
    user = repo.add(email="ann@example.com")
    await service.request_email_change(user, "new@example.com")
    assert notifier.sent[0][0] == "new@example.com"
    # A six-digit code, not a link, goes to the new address.
    assert notifier.sent[0][1].isdigit()
    assert len(notifier.sent[0][1]) == 6
    # Current address is unchanged until the code is confirmed.
    assert user.email == "ann@example.com"


async def test_email_change_confirm_applies(
    service: UserService, repo: InMemoryUserRepository, codes: FakeCodeStore
) -> None:
    user = repo.add(email="ann@example.com")
    await service.request_email_change(user, "new@example.com")
    assert codes.last_code is not None
    updated = await service.confirm_email_change(user, codes.last_code)
    assert updated.email == "new@example.com"
    assert user.email == "new@example.com"


async def test_email_change_confirm_rejects_bad_code(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    user = repo.add(email="ann@example.com")
    await service.request_email_change(user, "new@example.com")
    with pytest.raises(InvalidEmailChangeCodeError):
        await service.confirm_email_change(user, "000000")
