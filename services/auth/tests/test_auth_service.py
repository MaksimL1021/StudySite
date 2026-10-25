"""Unit tests for AuthService using an in-memory repository (no DB, no Redis).

На этой площадке регистрации нет: аккаунты заводит админ, поэтому и проверять
здесь нужно именно это — заведение ученика, вход и обновление пары токенов.
"""

import uuid
from datetime import UTC, datetime

import pytest
from app.core.config import Settings
from app.core.exceptions import (
    EmailAlreadyExistsError,
    InactiveUserError,
    InvalidCredentialsError,
    InvalidTokenError,
)
from app.core.security import verify_password
from app.models.user import User
from app.repositories.user import UserRepository
from app.services.auth import AuthService

from sfc_schemas.user import AdminUserCreate, UserLogin, UserRole

STUDENT = AdminUserCreate(email="pupil@example.com", password="password123", full_name="Петя")
CREDENTIALS = UserLogin(email=STUDENT.email, password=STUDENT.password)


class InMemoryUserRepository(UserRepository):
    """UserRepository backed by a dict so service logic is testable without a DB."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.users: dict[uuid.UUID, User] = {}

    async def get_by_email(self, email: str) -> User | None:
        return next((u for u in self.users.values() if u.email == email), None)

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    async def create(
        self, *, email: str, hashed_password: str, full_name: str, is_verified: bool = False
    ) -> User:
        user = User(
            id=uuid.uuid4(),
            email=email,
            hashed_password=hashed_password,
            full_name=full_name,
            role=UserRole.STUDENT,
            is_active=True,
            is_verified=is_verified,
            created_at=datetime.now(UTC),
        )
        self.users[user.id] = user
        return user

    async def mark_verified(self, user: User) -> User:
        user.is_verified = True
        return user

    async def update_password(self, user: User, hashed_password: str) -> User:
        user.hashed_password = hashed_password
        return user


@pytest.fixture
def repo() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def service(repo: InMemoryUserRepository, settings: Settings) -> AuthService:
    return AuthService(repo, settings)


@pytest.mark.asyncio
async def test_create_student_stores_a_hash_not_the_password(service: AuthService) -> None:
    user = await service.create_student(STUDENT)

    assert user.hashed_password != STUDENT.password
    assert verify_password(STUDENT.password, user.hashed_password)


@pytest.mark.asyncio
async def test_created_student_can_sign_in_right_away(service: AuthService) -> None:
    # Подтверждать почту нечем и незачем: пароль ученику называет преподаватель.
    await service.create_student(STUDENT)

    tokens = await service.authenticate(CREDENTIALS)

    assert tokens.access_token and tokens.refresh_token


@pytest.mark.asyncio
async def test_create_student_rejects_duplicate_email(service: AuthService) -> None:
    await service.create_student(STUDENT)

    with pytest.raises(EmailAlreadyExistsError):
        await service.create_student(
            AdminUserCreate(email=STUDENT.email, password="password123", full_name="Двойник")
        )


@pytest.mark.asyncio
async def test_authenticate_rejects_wrong_password(service: AuthService) -> None:
    await service.create_student(STUDENT)

    with pytest.raises(InvalidCredentialsError):
        await service.authenticate(UserLogin(email=STUDENT.email, password="wrong-password"))


@pytest.mark.asyncio
async def test_authenticate_rejects_unknown_email(service: AuthService) -> None:
    with pytest.raises(InvalidCredentialsError):
        await service.authenticate(CREDENTIALS)


@pytest.mark.asyncio
async def test_authenticate_rejects_disabled_account(
    service: AuthService, repo: InMemoryUserRepository
) -> None:
    user = await service.create_student(STUDENT)
    user.is_active = False

    with pytest.raises(InactiveUserError):
        await service.authenticate(CREDENTIALS)


@pytest.mark.asyncio
async def test_refresh_issues_a_new_pair(service: AuthService) -> None:
    await service.create_student(STUDENT)
    tokens = await service.authenticate(CREDENTIALS)

    refreshed = await service.refresh(tokens.refresh_token)

    assert refreshed.access_token and refreshed.refresh_token


@pytest.mark.asyncio
async def test_refresh_rejects_garbage_token(service: AuthService) -> None:
    with pytest.raises(InvalidTokenError):
        await service.refresh("not-a-token")


@pytest.mark.asyncio
async def test_refresh_rejects_an_access_token(service: AuthService) -> None:
    await service.create_student(STUDENT)
    tokens = await service.authenticate(CREDENTIALS)

    # Пара токенов разного типа не взаимозаменяема: иначе коротким access
    # можно было бы бесконечно продлевать сессию.
    with pytest.raises(InvalidTokenError):
        await service.refresh(tokens.access_token)


@pytest.mark.asyncio
async def test_get_active_user_returns_the_student(service: AuthService) -> None:
    created = await service.create_student(STUDENT)

    found = await service.get_active_user(created.id)

    assert found.email == STUDENT.email
