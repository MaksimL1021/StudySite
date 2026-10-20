"""widen username columns to fit an email address

Логин саморегистрированного аккаунта это его почта, а она длиннее 64 символов.
Та же ширина нужна в user_page_states: там сохранённые ответы учеников лежат по
тому же логину.

Revision ID: 20261021_0007
Revises: 20261021_0006
Create Date: 2026-10-21 00:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261021_0007"
down_revision: Union[str, None] = "20261021_0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABLES = (("users", "username"), ("user_page_states", "username"), ("auth_codes", "username"))


def upgrade() -> None:
    for table, column in _TABLES:
        with op.batch_alter_table(table) as batch:
            batch.alter_column(
                column,
                existing_type=sa.String(length=64),
                type_=sa.String(length=320),
                existing_nullable=False,
            )


def downgrade() -> None:
    for table, column in _TABLES:
        with op.batch_alter_table(table) as batch:
            batch.alter_column(
                column,
                existing_type=sa.String(length=320),
                type_=sa.String(length=64),
                existing_nullable=False,
            )
