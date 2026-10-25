"""Integration tests for the auth HTTP API against a real PostgreSQL database.

Skipped unless TEST_DATABASE_URL is set. CI sets it; to run locally point it at
the docker-compose postgres, e.g.:
    TEST_DATABASE_URL=postgresql+asyncpg://sfc:changeme@localhost:5432/sfc pytest

Redis is replaced with an in-memory fake, so the suite needs only PostgreSQL.
Писем и кодов здесь нет вовсе: на площадке аккаунты заводит админ.
"""

import os
import uuid
from collections.abc import AsyncIterator

import pytest

if not os.getenv("TEST_DATABASE_URL"):
    pytest.skip("TEST_DATABASE_URL not set", allow_module_level=True)

# Imported below the skip guard so the app is only loaded when the DB is present.
DB_URL = os.environ["TEST_DATABASE_URL"]

import pytest_asyncio
from app.api.deps import get_rate_limiter
from app.core.rate_limit import Rule
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_session
from app.main import app
from app.models.user import User
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from sfc_schemas.user import UserRole

ADMIN_PASSWORD = "password123"


class FakeRateLimiter:
    """Счётчик попыток в памяти: Redis в этом наборе тестов не поднимаем."""

    def __init__(self) -> None:
        self.counts: dict[str, int] = {}

    async def hit(self, key: str, rule: Rule) -> int:
        full_key = f"{rule.name}:{key}"
        self.counts[full_key] = self.counts.get(full_key, 0) + 1
        if self.counts[full_key] <= rule.limit:
            return 0
        return rule.window_seconds


@pytest.fixture
def rate_limiter() -> FakeRateLimiter:
    return FakeRateLimiter()


@pytest_asyncio.fixture
async def client(rate_limiter: FakeRateLimiter) -> AsyncIterator[AsyncClient]:
    """HTTP client wired to a fresh schema, with a fake rate limiter."""
    engine = create_async_engine(DB_URL)
    sessionmaker = async_sessionmaker(engine, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Админа заводим прямо в базе: завести его через API нельзя, потому что для
    # этого уже нужен админ. На проде первый админ ставится так же, руками.
    async with sessionmaker() as session:
        session.add(
            User(
                email="admin@example.com",
                hashed_password=hash_password(ADMIN_PASSWORD),
                full_name="Админ",
                role=UserRole.ADMIN,
                is_verified=True,
            )
        )
        await session.commit()

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with sessionmaker() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_rate_limiter] = lambda: rate_limiter
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as http:
            yield http
    finally:
        app.dependency_overrides.clear()
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await engine.dispose()


def _student() -> dict[str, str]:
    """Уникальный ученик, чтобы тесты не зависели друг от друга."""
    return {
        "email": f"{uuid.uuid4().hex}@example.com",
        "password": "password123",
        "full_name": "Ученик",
    }


async def _admin_token(client: AsyncClient) -> str:
    response = await client.post(
        "/auth/login", json={"email": "admin@example.com", "password": ADMIN_PASSWORD}
    )
    assert response.status_code == 200, response.text
    return str(response.json()["access_token"])


async def test_admin_creates_a_student_who_can_sign_in(client: AsyncClient) -> None:
    token = await _admin_token(client)
    student = _student()

    created = await client.post(
        "/auth/users", json=student, headers={"Authorization": f"Bearer {token}"}
    )
    assert created.status_code == 201, created.text
    assert created.json()["role"] == "student"
    # Подтверждать почту нечем: аккаунт выдан преподавателем, он же назвал пароль.
    assert created.json()["is_verified"] is True
    assert "hashed_password" not in created.json()

    duplicate = await client.post(
        "/auth/users", json=student, headers={"Authorization": f"Bearer {token}"}
    )
    assert duplicate.status_code == 409

    logged_in = await client.post(
        "/auth/login", json={"email": student["email"], "password": student["password"]}
    )
    assert logged_in.status_code == 200, logged_in.text
    tokens = logged_in.json()

    me = await client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == student["email"]

    refreshed = await client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200

    wrong_type = await client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]})
    assert wrong_type.status_code == 401


async def test_students_cannot_create_accounts(client: AsyncClient) -> None:
    admin_token = await _admin_token(client)
    student = _student()
    await client.post(
        "/auth/users", json=student, headers={"Authorization": f"Bearer {admin_token}"}
    )
    logged_in = await client.post(
        "/auth/login", json={"email": student["email"], "password": student["password"]}
    )
    student_token = logged_in.json()["access_token"]

    forbidden = await client.post(
        "/auth/users", json=_student(), headers={"Authorization": f"Bearer {student_token}"}
    )

    assert forbidden.status_code == 403


async def test_creating_an_account_requires_a_token(client: AsyncClient) -> None:
    assert (await client.post("/auth/users", json=_student())).status_code == 401


async def test_login_with_wrong_password_is_rejected(client: AsyncClient) -> None:
    token = await _admin_token(client)
    student = _student()
    await client.post("/auth/users", json=student, headers={"Authorization": f"Bearer {token}"})

    bad = await client.post(
        "/auth/login", json={"email": student["email"], "password": "wrong-password"}
    )

    assert bad.status_code == 401


async def test_me_requires_authentication(client: AsyncClient) -> None:
    assert (await client.get("/auth/me")).status_code == 401
