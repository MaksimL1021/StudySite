"""create tasks table

Revision ID: 20260403_0001
Revises:
Create Date: 2026-04-03 00:00:01
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20260403_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if inspector.has_table("tasks"):
        return

    op.create_table(
        "tasks",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("content_type", sa.String(length=32), nullable=False),
        sa.Column("template_type", sa.String(length=16), nullable=False),
        sa.Column("number", sa.String(length=16), nullable=False),
        sa.Column("problem_number", sa.String(length=16), nullable=False),
        sa.Column("text", sa.String(), nullable=False, server_default=""),
        sa.Column("answer", sa.String(), nullable=False, server_default=""),
        sa.Column("image_filename", sa.String(length=255), nullable=True),
        sa.Column("file_filename", sa.String(length=255), nullable=True),
        sa.Column("file_b_filename", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.String(length=32), nullable=False),
        sa.Column("updated_at", sa.String(length=32), nullable=True),
        sa.Column("created_by", sa.String(length=128), nullable=False, server_default=""),
        sa.Column("mode", sa.String(length=16), nullable=True),
        sa.Column("mode_version", sa.Integer(), nullable=True),
        sa.Column("collection_id", sa.String(length=128), nullable=True),
        sa.Column("order_index", sa.Integer(), nullable=True),
        sa.Column("prompt_type", sa.String(length=16), nullable=True),
        sa.Column("prompt_text", sa.String(), nullable=True),
        sa.Column("answer_kind", sa.String(length=32), nullable=True),
        sa.Column("answer_payload", sa.JSON(), nullable=True),
    )
    op.create_index("ix_tasks_content_type", "tasks", ["content_type"])
    op.create_index("ix_tasks_number", "tasks", ["number"])
    op.create_index("ix_tasks_mode", "tasks", ["mode"])
    op.create_index("ix_tasks_collection_id", "tasks", ["collection_id"])
    op.create_index("ix_tasks_answer_kind", "tasks", ["answer_kind"])


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if not inspector.has_table("tasks"):
        return

    op.drop_index("ix_tasks_answer_kind", table_name="tasks")
    op.drop_index("ix_tasks_collection_id", table_name="tasks")
    op.drop_index("ix_tasks_mode", table_name="tasks")
    op.drop_index("ix_tasks_number", table_name="tasks")
    op.drop_index("ix_tasks_content_type", table_name="tasks")
    op.drop_table("tasks")
