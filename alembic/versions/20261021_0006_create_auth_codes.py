"""create auth_codes table

Одноразовые коды подтверждения: регистрация, сброс пароля, смена почты.
Ключ составной (аккаунт + цель), поэтому код одной цели не подменяет другую, а
повторная отправка просто перезаписывает строку.

Revision ID: 20261021_0006
Revises: 20261021_0005
Create Date: 2026-10-21 00:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261021_0006"
down_revision: Union[str, None] = "20261021_0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "auth_codes",
        sa.Column("username", sa.String(length=64), nullable=False),
        sa.Column("purpose", sa.String(length=16), nullable=False),
        sa.Column("code_hash", sa.String(length=255), nullable=False),
        sa.Column("payload", sa.String(length=320), nullable=False, server_default=""),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("username", "purpose"),
    )


def downgrade() -> None:
    op.drop_table("auth_codes")
