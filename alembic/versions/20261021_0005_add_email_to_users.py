"""add email and email_verified to users

Колонки под вход по почте и подтверждение регистрации кодом.

Адрес хранится как NULL, когда его нет: под UNIQUE пустые строки друг с другом
не уживаются, а аккаунтов без почты (их завёл админ до регистрации) несколько.
Существующие строки получают `email_verified = 1`: подтверждать их почту нечем,
а блокировать вход людям, которые уже работают на сайте, нельзя.

Revision ID: 20261021_0005
Revises: 20260406_0004
Create Date: 2026-10-21 00:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261021_0005"
down_revision: Union[str, None] = "20260406_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("email", sa.String(length=320), nullable=True))
    op.add_column(
        "users",
        sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.text("1")),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    # bcrypt-хэш длиннее sha256; у SQLite длина строки не ограничивается, но
    # схему держим в одном виде с моделью, чтобы не разъехалось на другой базе.
    with op.batch_alter_table("users") as batch:
        batch.alter_column(
            "password_hash",
            existing_type=sa.String(length=128),
            type_=sa.String(length=255),
            existing_nullable=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.alter_column(
            "password_hash",
            existing_type=sa.String(length=255),
            type_=sa.String(length=128),
            existing_nullable=False,
        )
    op.drop_index("ix_users_email", table_name="users")
    op.drop_column("users", "email_verified")
    op.drop_column("users", "email")
