from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.db.session import Base


class UserOrm(Base):
    __tablename__ = "users"

    # Логин: у саморегистрированных аккаунтов это их почта, поэтому 320.
    username: Mapped[str] = mapped_column(String(320), primary_key=True)
    # 128 не хватало только впритык (bcrypt это 60 символов), но колонку всё
    # равно расширили: на случай перехода на argon2, где хэш длиннее.
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False, default="")
    role: Mapped[str] = mapped_column(String(16), nullable=False, default="user")
    created_by: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    created_at: Mapped[str] = mapped_column(String(32), nullable=False)
    # Адрес уникален, но хранится как NULL, когда его нет: пустые строки под
    # UNIQUE не уживаются друг с другом, а аккаунтов без почты у нас несколько.
    email: Mapped[str | None] = mapped_column(String(320), nullable=True, unique=True, index=True)
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
