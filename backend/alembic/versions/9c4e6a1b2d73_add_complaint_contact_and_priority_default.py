"""add complaint contact number and medium priority default

Revision ID: 9c4e6a1b2d73
Revises: d7af6363fd12
Create Date: 2026-12-14

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "9c4e6a1b2d73"
down_revision: str | Sequence[str] | None = "d7af6363fd12"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "complaints",
        sa.Column("contact_number", sa.String(length=10), nullable=True),
    )
    op.execute(
        sa.text(
            "UPDATE complaints AS complaint "
            "SET contact_number = customer.phone_number "
            "FROM customers AS customer "
            "WHERE complaint.customer_id = customer.id"
        )
    )
    op.alter_column(
        "complaints",
        "contact_number",
        existing_type=sa.String(length=10),
        nullable=False,
    )
    op.alter_column(
        "complaints",
        "priority",
        existing_type=sa.String(length=20),
        existing_nullable=False,
        server_default="MEDIUM",
    )


def downgrade() -> None:
    op.alter_column(
        "complaints",
        "priority",
        existing_type=sa.String(length=20),
        existing_nullable=False,
        server_default=None,
    )
    op.drop_column("complaints", "contact_number")
