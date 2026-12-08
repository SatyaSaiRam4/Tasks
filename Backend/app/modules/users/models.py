import uuid
from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(UTC)


class ConfirmationMode:
    STANDARD = "STANDARD"  # full "Did you really complete…?" dialog
    QUICK = "QUICK"  # lighter one-tap confirm sheet; still never a bare checkbox
    ALL = (STANDARD, QUICK)


class UserSettings(Base):
    """One row per user. Privacy defaults are deliberately closed: nothing is
    discoverable until the user opts in."""

    __tablename__ = "user_settings"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )

    # Appearance
    accent_color: Mapped[str | None] = mapped_column(String(16), nullable=True)
    animations_enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    reduced_motion: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)

    # Melo
    satya_enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)

    # Streak
    confirmation_mode: Mapped[str] = mapped_column(
        String(16), default=ConfirmationMode.QUICK, server_default=ConfirmationMode.QUICK, nullable=False
    )

    # Vault (0 = never auto-lock while the app stays in the foreground)
    vault_autolock_minutes: Mapped[int] = mapped_column(Integer, default=5, server_default="5", nullable=False)

    # Notifications
    notify_actions: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    notify_reminders: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    notify_streak_warnings: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    notify_achievements: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)

    # Privacy
    is_public_profile: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    show_current_streak: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    show_best_streak: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    show_achievements: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    # Others who look you up can see your profile photo (you always see your own).
    show_photo: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", nullable=False)
    # A soft click on every tap. Off until the user turns it on.
    tap_sound: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    # The highest streak badge (0 = Bronze … 5 = Master) the user has been
    # congratulated for; -1 for none yet. Kept here so every device agrees.
    badge_seen: Mapped[int] = mapped_column(Integer, default=-1, server_default="-1", nullable=False)

    # Community: the guidelines must be accepted before the profile can go public.
    guidelines_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Moderation (set by an admin, or automatically after several reports):
    # the photo is never shown to others, and the profile can't be made public.
    photo_hidden: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    public_locked: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now, nullable=False
    )


class ReportReason:
    NAME = "NAME"  # offensive or impersonating name or ID
    PHOTO = "PHOTO"  # offensive photo or emoji
    SPAM = "SPAM"
    OTHER = "OTHER"
    ALL = (NAME, PHOTO, SPAM, OTHER)


class ReportStatus:
    OPEN = "OPEN"
    ACTIONED = "ACTIONED"
    DISMISSED = "DISMISSED"


class ProfileReport(Base):
    """A user's report about another user's public profile (name, photo...).
    One open report per reporter and profile: repeats update it."""

    __tablename__ = "profile_reports"
    __table_args__ = (
        Index(
            "uq_profile_reports_open",
            "reporter_id",
            "reported_id",
            unique=True,
            postgresql_where="status = 'OPEN'",
        ),
        Index("ix_profile_reports_status_created", "status", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reporter_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reported_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reason: Mapped[str] = mapped_column(String(16), nullable=False)
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # What the profile showed when reported, so a later change can't hide it.
    reported_name: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(16), default=ReportStatus.OPEN, nullable=False)
    action: Mapped[str | None] = mapped_column(String(32), nullable=True)
    resolved_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)


class UserBlock(Base):
    """blocker never sees blocked's profile or photo, and blocked never sees blocker's."""

    __tablename__ = "user_blocks"
    __table_args__ = (UniqueConstraint("blocker_id", "blocked_id", name="uq_user_blocks_pair"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    blocker_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    blocked_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)
