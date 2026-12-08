"""Reports, blocks and moderation of public profiles.

What others can see of a user is only their public profile: name, User ID,
emoji or photo, streak and badges. Users can report one and block anyone they
found; admins review reports and act on the user. Enforcement is on the
server: a blocked pair never sees each other's profile or photo, a profile
reported by several people is held back until reviewed, a hidden photo is
never served to others, and a locked profile can't be made public again.
"""

import uuid
from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy import delete, exists, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.timeutil import utc_now
from app.modules.auth.models import User

from .models import ProfileReport, ReportReason, ReportStatus, UserBlock, UserSettings

# Open reports from this many different people hide a profile from search
# (and its photo) until an admin reviews them. Dismissing restores it.
HOLD_AFTER_REPORTS = 3
# Reports one user can send per day (on top of one open report per profile).
MAX_REPORTS_PER_DAY = 10
MODERATED_NAME = "Memo user"


class ModerationAction:
    DISMISS = "DISMISS"  # nothing wrong: close the reports
    HIDE_PHOTO = "HIDE_PHOTO"  # photo never shown to others again
    RESET_NAME = "RESET_NAME"  # name and emoji reset, new User ID
    MAKE_PRIVATE = "MAKE_PRIVATE"  # profile private; the user may turn it on again
    LOCK_PUBLIC = "LOCK_PUBLIC"  # profile private and can't be made public
    DISABLE_ACCOUNT = "DISABLE_ACCOUNT"  # the user can no longer sign in
    ALL = (DISMISS, HIDE_PHOTO, RESET_NAME, MAKE_PRIVATE, LOCK_PUBLIC, DISABLE_ACCOUNT)


def is_blocked(db: Session, a: uuid.UUID, b: uuid.UUID) -> bool:
    """True if either user blocked the other."""
    return bool(
        db.scalar(
            select(
                exists().where(
                    or_(
                        (UserBlock.blocker_id == a) & (UserBlock.blocked_id == b),
                        (UserBlock.blocker_id == b) & (UserBlock.blocked_id == a),
                    )
                )
            )
        )
    )


def on_hold(db: Session, user_id: uuid.UUID) -> bool:
    """Reported by several people and not yet reviewed."""
    reporters = db.scalar(
        select(func.count(func.distinct(ProfileReport.reporter_id))).where(
            ProfileReport.reported_id == user_id, ProfileReport.status == ReportStatus.OPEN
        )
    )
    return (reporters or 0) >= HOLD_AFTER_REPORTS


def can_see(db: Session, viewer: User, target: User, settings: UserSettings) -> bool:
    """Whether `viewer` may see `target`'s public profile."""
    return (
        target.is_active
        and settings.is_public_profile
        # Profiles made public before the guidelines existed stay hidden
        # until their owner accepts them (nothing is changed or deleted).
        and settings.guidelines_accepted_at is not None
        and not settings.public_locked
        and not is_blocked(db, viewer.id, target.id)
        and not on_hold(db, target.id)
    )


def find_by_public_id(db: Session, public_id: str) -> User | None:
    return db.scalar(select(User).where(func.upper(User.public_id) == public_id.strip().upper()))


def report(db: Session, reporter: User, public_id: str, reason: str, note: str | None) -> None:
    from .service import ensure_settings

    target = find_by_public_id(db, public_id)
    not_found = HTTPException(status.HTTP_404_NOT_FOUND, "No public profile found for that User ID.")
    if target is None:
        raise not_found
    if target.id == reporter.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't report yourself.")
    if reason not in ReportReason.ALL:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown reason.")
    settings = ensure_settings(db, target.id)
    # Only what the reporter could see can be reported (a held profile still can).
    if not (target.is_active and settings.is_public_profile and not is_blocked(db, reporter.id, target.id)):
        raise not_found
    note = (note or "").strip()[:500] or None

    existing = db.scalar(
        select(ProfileReport).where(
            ProfileReport.reporter_id == reporter.id,
            ProfileReport.reported_id == target.id,
            ProfileReport.status == ReportStatus.OPEN,
        )
    )
    if existing:  # reporting again only updates the open report
        existing.reason, existing.note = reason, note or existing.note
        db.commit()
        return

    since = utc_now() - timedelta(days=1)
    sent_today = db.scalar(
        select(func.count(ProfileReport.id)).where(ProfileReport.reporter_id == reporter.id, ProfileReport.created_at >= since)
    )
    if (sent_today or 0) >= MAX_REPORTS_PER_DAY:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "You've sent a lot of reports today. Please try tomorrow.")

    db.add(
        ProfileReport(
            reporter_id=reporter.id,
            reported_id=target.id,
            reason=reason,
            note=note,
            reported_name=target.display_name[:120],
            status=ReportStatus.OPEN,
        )
    )
    try:
        db.commit()
    except IntegrityError:  # the same report sent twice at once
        db.rollback()


def block(db: Session, blocker: User, public_id: str) -> None:
    """Blocks the user with that ID. Answers the same whether or not the ID
    exists, so blocking can't be used to probe IDs."""
    target = find_by_public_id(db, public_id)
    if target is None or target.id == blocker.id:
        return
    db.add(UserBlock(blocker_id=blocker.id, blocked_id=target.id))
    try:
        db.commit()
    except IntegrityError:  # already blocked
        db.rollback()


def unblock(db: Session, blocker: User, public_id: str) -> None:
    target = find_by_public_id(db, public_id)
    if target is None:
        return
    db.execute(delete(UserBlock).where(UserBlock.blocker_id == blocker.id, UserBlock.blocked_id == target.id))
    db.commit()


def blocked_list(db: Session, blocker: User) -> list[dict]:
    rows = db.execute(
        select(User.public_id, User.display_name, UserBlock.created_at)
        .join(UserBlock, UserBlock.blocked_id == User.id)
        .where(UserBlock.blocker_id == blocker.id)
        .order_by(UserBlock.created_at.desc())
    ).all()
    return [{"public_id": r.public_id, "display_name": r.display_name, "blocked_at": r.created_at} for r in rows]


# ---- Admin


def reports(db: Session, status_filter: str | None) -> list[dict]:
    from .service import ensure_settings, photo_url

    stmt = select(ProfileReport).order_by(ProfileReport.created_at.desc()).limit(200)
    if status_filter:
        stmt = stmt.where(ProfileReport.status == status_filter.upper())
    items = list(db.scalars(stmt))
    ids = {r.reporter_id for r in items} | {r.reported_id for r in items}
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_(ids)))} if ids else {}
    out = []
    for r in items:
        target = users.get(r.reported_id)
        settings = ensure_settings(db, target.id) if target else None
        out.append(
            {
                "id": r.id,
                "reason": r.reason,
                "note": r.note,
                "status": r.status,
                "action": r.action,
                "created_at": r.created_at,
                "resolved_at": r.resolved_at,
                "reported_name": r.reported_name,
                "reporter_public_id": users[r.reporter_id].public_id if r.reporter_id in users else None,
                "user_id": r.reported_id,
                "user_public_id": target.public_id if target else None,
                "user_display_name": target.display_name if target else None,
                "user_email": target.email if target else None,
                "user_avatar": target.avatar if target else None,
                "user_photo_url": photo_url(target) if target else None,
                "user_is_active": target.is_active if target else False,
                "photo_hidden": settings.photo_hidden if settings else False,
                "public_locked": settings.public_locked if settings else False,
                "open_reports": sum(1 for x in items if x.reported_id == r.reported_id and x.status == ReportStatus.OPEN),
            }
        )
    db.commit()
    return out


def resolve(db: Session, admin: User, report_id: uuid.UUID, action: str) -> None:
    """Acts on the reported user and closes every open report about them."""
    from .service import ensure_settings, generate_public_id

    if action not in ModerationAction.ALL:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Unknown action.")
    rep = db.get(ProfileReport, report_id)
    if rep is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found.")
    target = db.get(User, rep.reported_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "That account no longer exists.")
    if target.id == admin.id and action == ModerationAction.DISABLE_ACCOUNT:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't disable your own account.")
    settings = ensure_settings(db, target.id)

    if action == ModerationAction.HIDE_PHOTO:
        settings.photo_hidden = True
    elif action == ModerationAction.RESET_NAME:
        target.display_name = MODERATED_NAME
        target.avatar = None
        target.public_id = generate_public_id(db, "USER")
    elif action == ModerationAction.MAKE_PRIVATE:
        settings.is_public_profile = False
    elif action == ModerationAction.LOCK_PUBLIC:
        settings.is_public_profile = False
        settings.public_locked = True
    elif action == ModerationAction.DISABLE_ACCOUNT:
        target.is_active = False

    db.execute(
        update(ProfileReport)
        .where(ProfileReport.reported_id == target.id, ProfileReport.status == ReportStatus.OPEN)
        .values(
            status=ReportStatus.DISMISSED if action == ModerationAction.DISMISS else ReportStatus.ACTIONED,
            action=action,
            resolved_by=admin.id,
            resolved_at=utc_now(),
        )
    )
    db.commit()


def set_restrictions(db: Session, user_id: uuid.UUID, photo_hidden: bool | None, public_locked: bool | None) -> dict:
    """Undoes (or sets) a photo hide or public-profile lock."""
    from .service import ensure_settings

    if db.get(User, user_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    settings = ensure_settings(db, user_id)
    if photo_hidden is not None:
        settings.photo_hidden = photo_hidden
    if public_locked is not None:
        settings.public_locked = public_locked
        if public_locked:
            settings.is_public_profile = False
    db.commit()
    return {"photo_hidden": settings.photo_hidden, "public_locked": settings.public_locked}
