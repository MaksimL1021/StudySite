"""Access-grant schemas shared between the access service and its callers.

An access grant is a user's entitlement to a course until ``access_until``. The
access service is the authority on it; the payment service extends it via the
internal grant endpoint.
"""

from datetime import date
from uuid import UUID

from pydantic import Field

from sfc_schemas.common import ORMModel
from sfc_schemas.payment import PaymentKind


class AccessGrantSchema(ORMModel):
    """A user's access to one course."""

    course_id: str
    access_until: date


class AccessGrantRequest(ORMModel):
    """Internal request (payment → access) to grant or extend access.

    ``full`` grants access to ``closes_at``; ``installment`` extends by one month
    from the later of today / the current expiry, capped at ``closes_at``.
    """

    user_id: UUID
    course_id: str = Field(max_length=64)
    kind: PaymentKind
    closes_at: date
