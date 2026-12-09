"""Repeating reminders.

A reminder can repeat every day, week, month or year. `remind_at` is always
the next time; `repeat_start` is the first time, which later times are counted
from. Existing reminders get NONE (they don't repeat), so nothing changes for
them.

Revision ID: d4e9a7b2c6f1
Revises: c8f2d4a6e1b9
Create Date: 2026-12-09 10:00:00
"""

import sqlalchemy as sa

from alembic import op

revision = "d4e9a7b2c6f1"
down_revision = "c8f2d4a6e1b9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("reminders", sa.Column("repeat", sa.String(length=8), server_default="NONE", nullable=False))
    op.add_column("reminders", sa.Column("repeat_start", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("reminders", "repeat_start")
    op.drop_column("reminders", "repeat")
