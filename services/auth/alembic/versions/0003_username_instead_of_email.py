"""username instead of email

Площадка не шлёт писем: аккаунты раздаёт преподаватель, он же сообщает логин и
пароль. Почта в такой схеме лишнее поле, которое всё равно пришлось бы у кого-то
спрашивать, поэтому колонка переименована в username, а признак подтверждения
убран: подтверждать нечего.

Существующие адреса остаются как логины. Если у кого-то логин получится длиннее
64 символов (почта так не влезет), миграция упадёт на сужении типа - это лучше,
чем молча обрезать чей-то вход.

Revision ID: 0003
Revises: 0002
Create Date: 2026-10-26
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column("users", "email", new_column_name="username", type_=sa.String(length=64))
    # Индекс переименованную колонку переживает, но имя у него остаётся старым и
    # сбивает с толку в psql.
    op.execute("ALTER INDEX ix_users_email RENAME TO ix_users_username")
    op.drop_column("users", "is_verified")


def downgrade() -> None:
    op.execute("ALTER INDEX ix_users_username RENAME TO ix_users_email")
    op.add_column(
        "users",
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.alter_column("users", "username", new_column_name="email", type_=sa.String(length=320))
