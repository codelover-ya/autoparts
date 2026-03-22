"""logo_url as text for car brands and models

Revision ID: 004_logo_url_text
Revises: 003_add_vin_code
Create Date: 2026-03-21
"""
from alembic import op
import sqlalchemy as sa

revision = '004_logo_url_text'
down_revision = '003'
branch_labels = None
depends_on = None


def upgrade():
    # Change car_brands.logo_url from VARCHAR(500) to TEXT
    op.alter_column('car_brands', 'logo_url',
                    existing_type=sa.String(500),
                    type_=sa.Text(),
                    existing_nullable=True)

    # Add logo_url TEXT column to car_models
    op.add_column('car_models', sa.Column('logo_url', sa.Text(), nullable=True))


def downgrade():
    op.drop_column('car_models', 'logo_url')
    op.alter_column('car_brands', 'logo_url',
                    existing_type=sa.Text(),
                    type_=sa.String(500),
                    existing_nullable=True)
