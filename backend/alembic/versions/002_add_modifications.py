"""add car modifications

Revision ID: 002
Revises: 001
Create Date: 2024-01-02
"""
from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "car_modifications",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("car_model_id", sa.Integer, sa.ForeignKey("car_models.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("year_from", sa.String(20)),
        sa.Column("year_to", sa.String(20)),
        sa.Column("fuel_type", sa.String(50)),
        sa.Column("power_hp", sa.Integer),
        sa.Column("engine_code", sa.String(50)),
        sa.Column("engine_volume_cc", sa.Integer),
        sa.Column("body_type", sa.String(50)),
        sa.Column("is_active", sa.Boolean, default=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade():
    op.drop_table("car_modifications")
