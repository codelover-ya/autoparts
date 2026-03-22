"""add vin_code to products

Revision ID: 003
Revises: 002
Create Date: 2024-01-03
"""
from alembic import op
import sqlalchemy as sa

revision = "003"
down_revision = "002"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("products", sa.Column("vin_code", sa.String(200), nullable=True))


def downgrade():
    op.drop_column("products", "vin_code")
