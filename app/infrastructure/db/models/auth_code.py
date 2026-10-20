from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class AuthCodeOrm(Base):
    """Одноразовый 6-значный код: подтверждение почты, сброс пароля, смена адреса.

    Ключ составной (аккаунт + цель), поэтому на пользователя живёт ровно один код
    каждого вида: повторная отправка перезаписывает прежний, а код сброса нельзя
    предъявить вместо кода подтверждения.

    Сам код в базе не лежит: хранится bcrypt-хэш. Файл базы версионируется в git,
    и живой код в снапшоте означал бы чужой доступ к аккаунту.
    """

    __tablename__ = "auth_codes"

    username: Mapped[str] = mapped_column(String(320), primary_key=True)
    purpose: Mapped[str] = mapped_column(String(16), primary_key=True)
    code_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    # Что делаем, когда код сойдётся: для смены почты это новый адрес. Пустая
    # строка у кодов, которым нести нечего.
    payload: Mapped[str] = mapped_column(String(320), nullable=False, default="")
    # Время в UTC, без таймзоны: сравнивается только с datetime.utcnow().
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
