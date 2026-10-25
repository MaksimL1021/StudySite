"""Payment schemas shared between the payment service and its callers.

Payments are the ledger of purchases. Оплата идёт через интернет-эквайринг
Т-Банка: платёж заводится в статусе ``pending``, ученик платит на форме банка, и
доступ выдаётся по уведомлению банка на вебхук. Без настроенного терминала сервис
работает заглушкой (платёж сразу ``paid``) — чтобы локальный стек и тесты не
требовали боевых ключей.
"""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import Field

from sfc_schemas.common import ORMModel


class PaymentKind(StrEnum):
    """How the course was paid for."""

    FULL = "full"
    INSTALLMENT = "installment"


class PaymentStatus(StrEnum):
    """Lifecycle of a payment: заведён → оплачен либо отклонён."""

    PENDING = "pending"
    PAID = "paid"
    FAILED = "failed"


class PaymentCreate(ORMModel):
    """Request to buy (or renew) a course."""

    course_id: str = Field(max_length=64)
    kind: PaymentKind


class PaymentSchema(ORMModel):
    """A single payment row (purchase-history entry)."""

    id: UUID
    course_id: str
    amount: int
    kind: PaymentKind
    status: PaymentStatus
    # Когда ученик нажал «купить». Момент реального списания — в `paid_at`:
    # между ними проходит сколько угодно времени, а то и не проходит вовсе.
    created_at: datetime
    paid_at: datetime | None = None


class PaymentStart(ORMModel):
    """Ответ на «купить»: сам платёж и куда вести ученика платить.

    ``payment_url`` равен None, когда платить никуда не надо: так отвечает
    dev-заглушка, и доступ уже выдан.
    """

    payment: PaymentSchema
    payment_url: str | None = None
