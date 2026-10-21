"""Ограничение числа попыток: защита от перебора пароля и шестизначных кодов.

Правила перенесены из SFC (services/auth/app/core/rate_limit.py) без изменений:
лимиты специально разные по «цене» действия для нападающего. Вход перебирают по
одному адресу, поэтому жёстче всего ключ по почте. Запрос кода вдобавок шлёт
письмо живому человеку, поэтому три штуки в час на адрес.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from app.infrastructure.db.models.rate_limit import RateLimitOrm
from app.infrastructure.db.session import get_session_factory


@dataclass(frozen=True)
class Rule:
    """Сколько попыток за сколько секунд и под каким именем они считаются.

    Имя попадает в ключ, поэтому у каждого правила своё: лимит на вход и лимит
    на запрос кода не должны расходовать общий счётчик.
    """

    name: str
    limit: int
    window_seconds: int


LOGIN_IP = Rule("login-ip", limit=10, window_seconds=300)
LOGIN_IDENTITY = Rule("login-identity", limit=5, window_seconds=900)
REGISTER_IP = Rule("register-ip", limit=5, window_seconds=3600)
CODE_REQUEST_IDENTITY = Rule("code-request-identity", limit=3, window_seconds=3600)
CODE_REQUEST_IP = Rule("code-request-ip", limit=10, window_seconds=3600)
CODE_SUBMIT_IP = Rule("code-submit-ip", limit=10, window_seconds=900)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class RateLimiter:
    """Считает попытки по ключу в пределах окна правила."""

    def __init__(self, enabled: bool = True) -> None:
        self._enabled = enabled

    @staticmethod
    def _session_factory():
        return get_session_factory()

    def hit(self, rule: Rule, key: str) -> int:
        """Засчитать попытку. Вернуть 0, если можно, иначе секунды до разблокировки."""
        if not self._enabled or not key:
            return 0
        now = _utcnow()
        full_key = f"{rule.name}:{key.strip().lower()}"[:320]
        with self._session_factory()() as session:
            row = session.get(RateLimitOrm, full_key)
            if row is None or row.expires_at <= now:
                # Нового окна у просроченной строки нет, поэтому её не чиним, а
                # переоткрываем: счётчик начинается заново с этой попытки.
                if row is None:
                    row = RateLimitOrm(key=full_key)
                    session.add(row)
                row.count = 1
                row.expires_at = now + timedelta(seconds=rule.window_seconds)
                session.commit()
                return 0
            row.count += 1
            exceeded = row.count > rule.limit
            retry_after = int((row.expires_at - now).total_seconds())
            session.commit()
            return max(retry_after, 1) if exceeded else 0

    def purge_expired(self) -> int:
        """Удалить закрытые окна. Вернуть, сколько удалено."""
        now = _utcnow()
        with self._session_factory()() as session:
            rows = session.query(RateLimitOrm).filter(RateLimitOrm.expires_at <= now).all()
            for row in rows:
                session.delete(row)
            session.commit()
            return len(rows)
