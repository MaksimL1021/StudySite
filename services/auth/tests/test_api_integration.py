"""Integration tests for the auth HTTP API against a real PostgreSQL database.

Skipped unless TEST_DATABASE_URL is set. CI sets it; to run locally point it at
the docker-compose postgres, e.g.:
    TEST_DATABASE_URL=postgresql+asyncpg://sfc:changeme@localhost:5432/sfc pytest

Redis and the notification service are replaced with in-memory fakes so the
suite needs only PostgreSQL.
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
from app.api.deps import (
    get_code_store,
    get_notifier,
    get_rate_limiter,
    get_reset_code_store,
)
from app.core.rate_limit import Rule
from app.core.tokens import generate_code
from app.db.base import Base
from app.db.session import get_session
from app.main import app
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


class FakeCodeStore:
    """In-memory confirmation-code store, exposing the last code issued."""

    def __init__(self) -> None:
        self._store: dict[uuid.UUID, str] = {}
        self.last_code: str | None = None

    async def issue(self, user_id: uuid.UUID, ttl_seconds: int) -> str:
        code = generate_code()
        self._store[user_id] = code
        self.last_code = code
        return code

    async def verify(self, user_id: uuid.UUID, code: str) -> bool:
        if self._store.get(user_id) != code:
            return False
        del self._store[user_id]
        return True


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


class FakeNotifier:
    """No-op notification client."""

    async def send_verification_email(self, *, email: str, full_name: str, code: str) -> None:
        return None

    async def send_password_reset_email(self, *, email: str, full_name: str, code: str) -> None:
        return None


@pytest_asyncio.fixture
async def code_store() -> FakeCodeStore:
    return FakeCodeStore()


@pytest_asyncio.fixture
async def reset_code_store() -> FakeCodeStore:
    return FakeCodeStore()


@pytest_asyncio.fixture
async def rate_limiter() -> FakeRateLimiter:
    return FakeRateLimiter()


@pytest_asyncio.fixture
async def client(
    code_store: FakeCodeStore,
    reset_code_store: FakeCodeStore,
    rate_limiter: FakeRateLimiter,
) -> AsyncIterator[AsyncClient]:
    """HTTP client wired to a fresh schema, with fake Redis + notifier."""
    engine = create_async_engine(DB_URL)
    sessionmaker = async_sessionmaker(engine, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with sessionmaker() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_code_store] = lambda: code_store
    app.dependency_overrides[get_reset_code_store] = lambda: reset_code_store
    app.dependency_overrides[get_notifier] = FakeNotifier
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


def _registration() -> dict[str, str]:
    """A unique registration payload so tests stay independent."""
    return {
        "email": f"{uuid.uuid4().hex}@example.com",
        "password": "password123",
        "full_name": "Test User",
    }


async def test_full_auth_flow(client: AsyncClient, code_store: FakeCodeStore) -> None:
    reg = _registration()

    created = await client.post("/auth/register", json=reg)
    assert created.status_code == 201, created.text
    assert created.json()["role"] == "student"
    assert created.json()["is_verified"] is False
    assert "hashed_password" not in created.json()

    duplicate = await client.post("/auth/register", json=reg)
    assert duplicate.status_code == 409

    # Login is blocked until the email is verified.
    blocked = await client.post(
        "/auth/login", json={"email": reg["email"], "password": reg["password"]}
    )
    assert blocked.status_code == 403

    verified = await client.post(
        "/auth/verify", json={"email": reg["email"], "code": code_store.last_code}
    )
    assert verified.status_code == 200, verified.text

    logged_in = await client.post(
        "/auth/login", json={"email": reg["email"], "password": reg["password"]}
    )
    assert logged_in.status_code == 200
    tokens = logged_in.json()

    me = await client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == reg["email"]
    assert me.json()["is_verified"] is True

    assert (await client.get("/auth/me")).status_code == 401

    refreshed = await client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200
    assert refreshed.json()["access_token"]

    wrong_type = await client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]})
    assert wrong_type.status_code == 401


async def test_verify_rejects_wrong_code(client: AsyncClient) -> None:
    reg = _registration()
    await client.post("/auth/register", json=reg)
    bad = await client.post("/auth/verify", json={"email": reg["email"], "code": "000000"})
    assert bad.status_code == 400


async def test_login_with_wrong_password_is_rejected(client: AsyncClient) -> None:
    reg = _registration()
    await client.post("/auth/register", json=reg)
    bad = await client.post(
        "/auth/login", json={"email": reg["email"], "password": "wrong-password"}
    )
    assert bad.status_code == 401


async def test_password_reset_flow(
    client: AsyncClient, code_store: FakeCodeStore, reset_code_store: FakeCodeStore
) -> None:
    reg = _registration()
    await client.post("/auth/register", json=reg)
    await client.post("/auth/verify", json={"email": reg["email"], "code": code_store.last_code})

    forgot = await client.post("/auth/forgot-password", json={"email": reg["email"]})
    assert forgot.status_code == 200
    assert reset_code_store.last_code is not None

    reset = await client.post(
        "/auth/reset-password",
        json={
            "email": reg["email"],
            "code": reset_code_store.last_code,
            "new_password": "brand-new-pass-1",
        },
    )
    assert reset.status_code == 200, reset.text

    # Old password rejected, new one works.
    old = await client.post(
        "/auth/login", json={"email": reg["email"], "password": reg["password"]}
    )
    assert old.status_code == 401
    new = await client.post(
        "/auth/login", json={"email": reg["email"], "password": "brand-new-pass-1"}
    )
    assert new.status_code == 200


async def test_reset_password_rejects_wrong_code(client: AsyncClient) -> None:
    reg = _registration()
    await client.post("/auth/register", json=reg)
    await client.post("/auth/forgot-password", json={"email": reg["email"]})
    bad = await client.post(
        "/auth/reset-password",
        json={"email": reg["email"], "code": "000000", "new_password": "whatever-123"},
    )
    assert bad.status_code == 400


async def test_health_reports_ok(client: AsyncClient) -> None:
    r = await client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


async def test_login_is_blocked_after_too_many_wrong_passwords(
    client: AsyncClient, code_store: FakeCodeStore
) -> None:
    """Перебор пароля отсекается лимитом по почте (5 попыток за 15 минут)."""
    reg = _registration()
    await client.post("/auth/register", json=reg)
    await client.post("/auth/verify", json={"email": reg["email"], "code": code_store.last_code})
    wrong = {"email": reg["email"], "password": "not-the-password"}

    for _ in range(5):
        assert (await client.post("/auth/login", json=wrong)).status_code == 401

    blocked = await client.post("/auth/login", json=wrong)

    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    # Верный пароль тоже не проходит: иначе лимит обходился бы одной попыткой.
    right = await client.post(
        "/auth/login", json={"email": reg["email"], "password": reg["password"]}
    )
    assert right.status_code == 429


async def test_limit_does_not_leak_whether_an_account_exists(client: AsyncClient) -> None:
    """Ответ на исчерпанный лимит одинаков для существующей и выдуманной почты."""
    known = _registration()
    await client.post("/auth/register", json=known)
    unknown = {"email": "nobody@example.com", "password": "whatever123"}
    attempt = {"email": known["email"], "password": "whatever123"}

    for _ in range(5):
        await client.post("/auth/login", json=attempt)
        await client.post("/auth/login", json=unknown)

    for payload in (attempt, unknown):
        response = await client.post("/auth/login", json=payload)
        assert response.status_code == 429
        assert response.json()["detail"] == "Слишком много попыток. Попробуйте позже."
