"""Unit tests for UserService using an in-memory repository (no DB).

Профиль на площадке короткий: имя правит сам ученик, роли раздаёт админ. Смены
почты здесь нет, как нет и писем: аккаунт заводит преподаватель.
"""

import uuid
from collections.abc import Sequence
from datetime import UTC, datetime

import pytest
from app.core.exceptions import ForbiddenError, UserNotFoundError
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.user import UserService

from sfc_schemas.user import UserRole


class InMemoryUserRepository(UserRepository):
    """UserRepository backed by a dict so service logic is testable without a DB."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.users: dict[uuid.UUID, User] = {}

    def add(
        self, *, username: str, full_name: str = "Ann", role: UserRole = UserRole.STUDENT
    ) -> User:
        user = User(
            id=uuid.uuid4(),
            username=username,
            full_name=full_name,
            role=role,
            is_active=True,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    async def get_by_username(self, username: str) -> User | None:
        return next((u for u in self.users.values() if u.username == username), None)

    async def update_full_name(self, user: User, full_name: str) -> User:
        user.full_name = full_name
        return user

    async def update_role(self, user: User, role: UserRole) -> User:
        user.role = role
        return user

    def _match(self, query: str) -> list[User]:
        needle = query.strip().lower()
        rows = list(self.users.values())
        if not needle:
            return rows
        return [u for u in rows if needle in u.username.lower() or needle in u.full_name.lower()]

    async def list_page(self, query: str, limit: int, offset: int) -> Sequence[User]:
        return self._match(query)[offset : offset + limit]

    async def count(self, query: str) -> int:
        return len(self._match(query))

    async def delete(self, user: User) -> None:
        del self.users[user.id]


@pytest.fixture
def repo() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def service(repo: InMemoryUserRepository) -> UserService:
    return UserService(repo)


@pytest.mark.asyncio
async def test_update_name(service: UserService, repo: InMemoryUserRepository) -> None:
    user = repo.add(username="anna")

    updated = await service.update_name(user, "Новое Имя")

    assert updated.full_name == "Новое Имя"


@pytest.mark.asyncio
async def test_list_users_finds_by_login_and_name(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    repo.add(username="anna", full_name="Анна")
    repo.add(username="boris", full_name="Борис")

    page = await service.list_users("boris", limit=20, offset=0)

    assert page.total == 1
    assert page.items[0].username == "boris"


@pytest.mark.asyncio
async def test_set_role_promotes_a_student(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    admin = repo.add(username="admin", role=UserRole.ADMIN)
    student = repo.add(username="pupil")

    updated = await service.set_role(admin, student.id, UserRole.TEACHER)

    assert updated.role is UserRole.TEACHER


@pytest.mark.asyncio
async def test_set_role_refuses_to_change_your_own(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    admin = repo.add(username="admin", role=UserRole.ADMIN)

    # Разжаловав себя, админ потерял бы и сам экран ролей, а если админ один,
    # то права потеряла бы вся площадка.
    with pytest.raises(ForbiddenError):
        await service.set_role(admin, admin.id, UserRole.STUDENT)


@pytest.mark.asyncio
async def test_set_role_rejects_unknown_user(
    service: UserService, repo: InMemoryUserRepository
) -> None:
    admin = repo.add(username="admin", role=UserRole.ADMIN)

    with pytest.raises(UserNotFoundError):
        await service.set_role(admin, uuid.uuid4(), UserRole.TEACHER)


@pytest.mark.asyncio
async def test_admin_deletes_user(service: UserService, repo: InMemoryUserRepository) -> None:
    admin = repo.add(username="boss", role=UserRole.ADMIN)
    student = repo.add(username="anna")
    await service.delete_user(admin, student.id)
    assert student.id not in repo.users
    assert admin.id in repo.users


@pytest.mark.asyncio
async def test_admin_cannot_delete_self(service: UserService, repo: InMemoryUserRepository) -> None:
    admin = repo.add(username="boss", role=UserRole.ADMIN)
    with pytest.raises(ForbiddenError):
        await service.delete_user(admin, admin.id)
    assert admin.id in repo.users


@pytest.mark.asyncio
async def test_delete_unknown_user(service: UserService, repo: InMemoryUserRepository) -> None:
    admin = repo.add(username="boss", role=UserRole.ADMIN)
    with pytest.raises(UserNotFoundError):
        await service.delete_user(admin, uuid.uuid4())
