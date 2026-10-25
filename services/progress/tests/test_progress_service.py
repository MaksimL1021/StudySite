"""Unit tests for ProgressService with an in-memory repository (no DB).

Сервис намеренно ничего не знает про содержание курса: он хранит непрозрачные
`item_id`, разложенные по namespace. Поэтому проверяем ровно его обязанности:
полнота ответа, идемпотентность отметок и устойчивость к мусору в базе.
"""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime

import pytest
from app.repositories.progress_flag import ProgressFlagRepository
from app.services.progress import ProgressService

from sfc_schemas.progress import ProgressFlagUpdate, ProgressNamespace

COURSE = "ege-full-2027"


@dataclass
class Flag:
    """Строка таблицы ровно в том объёме, в каком её читает сервис."""

    user_id: uuid.UUID
    course_id: str
    namespace: str
    item_id: str
    created_at: datetime


class InMemoryRepository(ProgressFlagRepository):
    """ProgressFlagRepository на списке: логика сервиса проверяется без базы."""

    def __init__(self) -> None:  # noqa: D107 - intentionally skips the DB session ctor
        self.flags: list[Flag] = []

    async def list_for_course(self, user_id: uuid.UUID, course_id: str) -> Sequence[Flag]:
        return [f for f in self.flags if f.user_id == user_id and f.course_id == course_id]

    async def add(self, user_id: uuid.UUID, course_id: str, namespace: str, item_id: str) -> None:
        if any(
            f.user_id == user_id
            and f.course_id == course_id
            and f.namespace == namespace
            and f.item_id == item_id
            for f in self.flags
        ):
            return
        self.flags.append(
            Flag(
                user_id=user_id,
                course_id=course_id,
                namespace=namespace,
                item_id=item_id,
                created_at=datetime.now(UTC),
            )
        )

    async def remove(
        self, user_id: uuid.UUID, course_id: str, namespace: str, item_id: str
    ) -> None:
        self.flags = [
            f
            for f in self.flags
            if not (
                f.user_id == user_id
                and f.course_id == course_id
                and f.namespace == namespace
                and f.item_id == item_id
            )
        ]


@pytest.fixture
def repo() -> InMemoryRepository:
    return InMemoryRepository()


@pytest.fixture
def service(repo: InMemoryRepository) -> ProgressService:
    return ProgressService(repo)


@pytest.fixture
def user() -> uuid.UUID:
    return uuid.uuid4()


async def test_empty_state_lists_every_namespace(service: ProgressService, user: uuid.UUID) -> None:
    state = await service.get_state(user, COURSE)

    # Пустые списки, а не отсутствующие ключи: клиенту не надо проверять наличие.
    assert set(state.flags) == set(ProgressNamespace)
    assert all(items == [] for items in state.flags.values())


async def test_set_and_read_a_marker(service: ProgressService, user: uuid.UUID) -> None:
    await service.set_flag(
        user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="1:кр", done=True)
    )

    state = await service.get_state(user, COURSE)

    assert state.flags[ProgressNamespace.works] == ["1:кр"]


async def test_setting_twice_changes_nothing(
    service: ProgressService, repo: InMemoryRepository, user: uuid.UUID
) -> None:
    for _ in range(2):
        await service.set_flag(
            user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="1:кр", done=True)
        )

    assert len(repo.flags) == 1


async def test_clearing_a_marker(service: ProgressService, user: uuid.UUID) -> None:
    await service.set_flag(
        user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="1:кр", done=True)
    )
    await service.set_flag(
        user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="1:кр", done=False)
    )

    state = await service.get_state(user, COURSE)

    assert state.flags[ProgressNamespace.works] == []


async def test_clearing_what_was_never_set_is_fine(
    service: ProgressService, user: uuid.UUID
) -> None:
    await service.set_flag(
        user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="нет-такого", done=False)
    )

    state = await service.get_state(user, COURSE)

    assert state.flags[ProgressNamespace.works] == []


async def test_progress_is_per_user(
    service: ProgressService, user: uuid.UUID, repo: InMemoryRepository
) -> None:
    other = uuid.uuid4()
    await service.set_flag(
        user, COURSE, ProgressNamespace.works, ProgressFlagUpdate(item_id="1:кр", done=True)
    )

    state = await service.get_state(other, COURSE)

    assert state.flags[ProgressNamespace.works] == []


async def test_unknown_namespace_in_the_table_is_skipped(
    service: ProgressService, repo: InMemoryRepository, user: uuid.UUID
) -> None:
    # Отметка, оставшаяся от снятой фичи, не должна ронять загрузку курса.
    repo.flags.append(
        Flag(
            user_id=user,
            course_id=COURSE,
            namespace="что-то-забытое",
            item_id="x",
            created_at=datetime.now(UTC),
        )
    )

    state = await service.get_state(user, COURSE)

    assert all(items == [] for items in state.flags.values())
