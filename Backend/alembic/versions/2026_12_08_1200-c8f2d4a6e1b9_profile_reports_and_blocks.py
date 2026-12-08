"""Profile reports, blocks and moderation flags.

Users can report a public profile (name, photo...) and block another user;
admins review reports. The guidelines must be accepted before a profile goes
public. Both new tables get row-level security like every other table
(b7e1c3d9f4a2).

Revision ID: c8f2d4a6e1b9
Revises: b7e1c3d9f4a2
Create Date: 2026-12-08 12:00:00
"""

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "c8f2d4a6e1b9"
down_revision = "b7e1c3d9f4a2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("user_settings", sa.Column("guidelines_accepted_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "user_settings", sa.Column("photo_hidden", sa.Boolean(), server_default="false", nullable=False)
    )
    op.add_column(
        "user_settings", sa.Column("public_locked", sa.Boolean(), server_default="false", nullable=False)
    )

    op.create_table(
        "profile_reports",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "reporter_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column(
            "reported_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("reason", sa.String(16), nullable=False),
        sa.Column("note", sa.String(500), nullable=True),
        sa.Column("reported_name", sa.String(120), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("action", sa.String(32), nullable=True),
        sa.Column(
            "resolved_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
        ),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_profile_reports_reporter_id", "profile_reports", ["reporter_id"])
    op.create_index("ix_profile_reports_reported_id", "profile_reports", ["reported_id"])
    op.create_index("ix_profile_reports_status_created", "profile_reports", ["status", "created_at"])
    op.create_index(
        "uq_profile_reports_open",
        "profile_reports",
        ["reporter_id", "reported_id"],
        unique=True,
        postgresql_where=sa.text("status = 'OPEN'"),
    )

    op.create_table(
        "user_blocks",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "blocker_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column(
            "blocked_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("blocker_id", "blocked_id", name="uq_user_blocks_pair"),
    )
    op.create_index("ix_user_blocks_blocker_id", "user_blocks", ["blocker_id"])
    op.create_index("ix_user_blocks_blocked_id", "user_blocks", ["blocked_id"])

    op.execute("ALTER TABLE profile_reports ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_table("user_blocks")
    op.drop_table("profile_reports")
    op.drop_column("user_settings", "public_locked")
    op.drop_column("user_settings", "photo_hidden")
    op.drop_column("user_settings", "guidelines_accepted_at")
