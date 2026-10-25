"""Course-catalogue schemas shared between the course service and its callers.

The course service owns only the *commercial* fields of a course (price, monthly
price, status, close date). Editorial content (descriptions, benefits, artwork)
lives in the frontend keyed by the same ``id``.
"""

from datetime import date
from enum import StrEnum

from pydantic import Field

from sfc_schemas.common import ORMModel


class CourseStatus(StrEnum):
    """Whether a course can be purchased right now."""

    OPEN = "open"
    SOON = "soon"


class CourseSchema(ORMModel):
    """Public commercial representation of a catalogue course."""

    id: str = Field(max_length=64)
    title: str = Field(max_length=200)
    # Full one-time price in rubles.
    price_full: int = Field(ge=0)
    # Monthly instalment price in rubles; ``None`` → the course is one-time only.
    price_installment: int | None = Field(default=None, ge=0)
    status: CourseStatus
    # Date the course closes: access can never be granted beyond it.
    closes_at: date
