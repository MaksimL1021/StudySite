"""Одноразовые 6-значные коды: подтверждение почты, сброс пароля, смена адреса.

Правила те же, что в SFC (там коды живут в Redis, здесь в SQLite, потому что
Redis в этом проекте нет):

- на пользователя и цель живёт один код, повторная выдача затирает предыдущий
  и возвращает свежий бюджет попыток (иначе прошлые промахи съедали бы код ещё
  до первого ввода);
- верный код стирается сразу: предъявить его второй раз нельзя;
- неверный код НЕ стирается (опечатка не должна заставлять просить новый), но
  промахи считаются, и после `max_attempts` код выбрасывается. Без счётчика
  шестизначный код перебирается в лоб, пока жив его срок.
"""

import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from enum import StrEnum

from sqlalchemy import delete, select

from app.core.passwords import hash_password, verify_password
from app.infrastructure.db.models.auth_code import AuthCodeOrm
from app.infrastructure.db.session import get_session_factory


class CodePurpose(StrEnum):
    """Зачем выдан код. Разные цели не взаимозаменяемы."""

    REGISTER = "register"
    RESET = "reset"
    EMAIL_CHANGE = "email_change"


@dataclass(frozen=True)
class IssuedCode:
    """Выданный код и его срок жизни в минутах (срок печатается в письме)."""

    code: str
    ttl_minutes: int


def generate_code() -> str:
    """Шестизначный код с ведущими нулями."""
    return f"{secrets.randbelow(1_000_000):06d}"


def _utcnow() -> datetime:
    """Текущее время UTC без таймзоны: ровно в таком виде оно лежит в колонке."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class CodeService:
    """Выдаёт и проверяет одноразовые коды."""

    def __init__(self, max_attempts: int = 5) -> None:
        self._max_attempts = max_attempts

    @staticmethod
    def _session_factory():
        return get_session_factory()

    def issue(
        self,
        username: str,
        purpose: CodePurpose,
        ttl_minutes: int,
        payload: str = "",
    ) -> IssuedCode:
        """Выдать свежий код, заменив прежний код этой же цели."""
        code = generate_code()
        now = _utcnow()
        with self._session_factory()() as session:
            row = session.get(AuthCodeOrm, (username, purpose.value))
            if row is None:
                row = AuthCodeOrm(username=username, purpose=purpose.value, created_at=now)
                session.add(row)
            row.code_hash = hash_password(code)
            row.payload = payload
            row.expires_at = now + timedelta(minutes=ttl_minutes)
            row.attempts = 0
            row.created_at = now
            session.commit()
        return IssuedCode(code=code, ttl_minutes=ttl_minutes)

    def verify(self, username: str, purpose: CodePurpose, code: str) -> str | None:
        """Проверить код. Вернуть payload (возможно пустой) или None, если не сошёлся.

        Пустая строка это успех: `None` означает именно отказ, поэтому
        вызывающий код должен сравнивать с None, а не проверять на правдивость.
        """
        with self._session_factory()() as session:
            row = session.get(AuthCodeOrm, (username, purpose.value))
            if row is None:
                return None
            if row.expires_at <= _utcnow():
                session.delete(row)
                session.commit()
                return None
            if not verify_password((code or "").strip(), row.code_hash):
                row.attempts += 1
                if row.attempts >= self._max_attempts:
                    session.delete(row)
                session.commit()
                return None
            payload = row.payload
            session.delete(row)
            session.commit()
            return payload

    def pending_payload(self, username: str, purpose: CodePurpose) -> str | None:
        """Payload живого кода (или None, если код не выдан или уже просрочен).

        Нужно экрану, чтобы показать «код отправлен на такой-то адрес»: сам код
        при этом не раскрывается, в базе он лежит только хэшем.
        """
        with self._session_factory()() as session:
            row = session.get(AuthCodeOrm, (username, purpose.value))
            if row is None or row.expires_at <= _utcnow():
                return None
            return row.payload

    def drop(self, username: str, purpose: CodePurpose) -> None:
        """Убрать код, не дожидаясь срока (например, аккаунт уже подтверждён)."""
        with self._session_factory()() as session:
            session.execute(
                delete(AuthCodeOrm).where(
                    AuthCodeOrm.username == username,
                    AuthCodeOrm.purpose == purpose.value,
                )
            )
            session.commit()

    def purge_expired(self) -> int:
        """Удалить просроченные коды. Вернуть, сколько удалено."""
        with self._session_factory()() as session:
            rows = (
                session.execute(select(AuthCodeOrm).where(AuthCodeOrm.expires_at <= _utcnow()))
                .scalars()
                .all()
            )
            for row in rows:
                session.delete(row)
            session.commit()
            return len(rows)
