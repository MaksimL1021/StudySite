"""Learning-progress schemas shared between the progress service and its callers.

Progress is deliberately content-agnostic: every trackable marker in a course is
just an opaque string ``item_id`` living under a ``namespace``. The backend never
interprets these ids (``"17:kr:0"``, a variant id, a favourite task id …) — it only
stores membership per user and course. Adding a new kind of marker is a one-line
change here (a new :class:`ProgressNamespace` member); the store, endpoints and
tables stay the same.
"""

from enum import StrEnum

from pydantic import BaseModel, Field


class ProgressNamespace(StrEnum):
    """The kinds of per-course markers a user can toggle.

    Each maps to one former localStorage bucket on the frontend. Extend by adding
    a member — no schema, table or endpoint change needed.
    """

    plan = "plan"  # «пройдено» на шагах Плана (17:kr:0, pysub:…, info:welcome)
    variants = "variants"  # решённые варианты
    python = "python"  # пройденные подблоки курса «Python с нуля»
    works = "works"  # «работа пройдена» на номерах
    announcements = "announcements"  # прочитанные объявления
    favorites = "favorites"  # избранные задачи (id; карточку собирает клиент)
    solved = "solved"  # задачи ДЗ, решённые верно (id задачи)
    failed = "failed"  # задачи ДЗ, последняя попытка которых неверная (id задачи)


class ProgressFlagUpdate(BaseModel):
    """Set (``done=true``) or clear (``done=false``) one marker. Idempotent."""

    item_id: str = Field(max_length=128)
    done: bool


class ProgressState(BaseModel):
    """The full progress of one user in one course: namespace → set of item ids.

    Every namespace is always present (empty list when nothing is marked), so the
    client can read ``state.flags[ns]`` without missing-key checks.
    """

    flags: dict[ProgressNamespace, list[str]]
