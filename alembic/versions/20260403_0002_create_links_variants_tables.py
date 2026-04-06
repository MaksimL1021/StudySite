"""create links and variants tables

Revision ID: 20260403_0002
Revises: 20260403_0001
Create Date: 2026-04-03 23:59:00
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20260403_0002"
down_revision = "20260403_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("links"):
        op.create_table(
            "links",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("url", sa.String(length=2048), nullable=False),
            sa.Column("link_type", sa.String(length=32), nullable=False, server_default="link"),
            sa.Column(
                "category",
                sa.String(length=255),
                nullable=False,
                server_default="Ссылки для подготовки к ЕГЭ",
            ),
            sa.Column("order_index", sa.Integer(), nullable=False),
        )
        op.create_index("ix_links_order_index", "links", ["order_index"])

    if not inspector.has_table("variants"):
        op.create_table(
            "variants",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("tab_type", sa.String(length=32), nullable=False),
            sa.Column("group_idx", sa.Integer(), nullable=False),
            sa.Column("author_idx", sa.Integer(), nullable=True),
            sa.Column("order_index", sa.Integer(), nullable=False),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("url", sa.String(length=2048), nullable=False),
        )
        op.create_index("ix_variants_tab_type", "variants", ["tab_type"])
        op.create_index("ix_variants_group_idx", "variants", ["group_idx"])
        op.create_index("ix_variants_author_idx", "variants", ["author_idx"])


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if inspector.has_table("variants"):
        op.drop_index("ix_variants_author_idx", table_name="variants")
        op.drop_index("ix_variants_group_idx", table_name="variants")
        op.drop_index("ix_variants_tab_type", table_name="variants")
        op.drop_table("variants")

    if inspector.has_table("links"):
        op.drop_index("ix_links_order_index", table_name="links")
        op.drop_table("links")
