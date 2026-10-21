from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class RateLimitOrm(Base):
    """Счётчик попыток в фиксированном окне: вход, регистрация, запрос кодов.

    Окно фиксированное: строка живёт ровно `window_seconds` с первой попытки, и
    все попытки внутри окна считаются в один счётчик. Скользящее окно точнее, но
    дороже, а задача здесь отсечь перебор, а не считать трафик.

    В SFC эти счётчики лежат в Redis; здесь Redis нет, поэтому SQLite.
    """

    __tablename__ = "auth_rate_limits"

    key: Mapped[str] = mapped_column(String(320), primary_key=True)
    count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
