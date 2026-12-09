from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import timeutil
from app.modules.whatsapp import service as whatsapp

from .models import Reminder, ReminderStatus, WhatsAppStatus
from .repeat import next_time


def _require_verified(db: Session, phone: str | None) -> None:
    """A WhatsApp number must have been asked (and not said STOP) to be saved
    on a reminder; the worker only sends once its owner has replied YES."""
    if phone and whatsapp.contact_status(db, phone) not in (whatsapp.ContactStatus.VERIFIED, whatsapp.ContactStatus.PENDING):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "This number hasn't allowed Memo reminders yet: its owner replies YES to Memo's WhatsApp message.",
        )


def _require_allowance(db: Session, user_id: UUID) -> None:
    """402 SUBSCRIPTIONREQUIRED when the 3 free WhatsApp reminders are used and there's no plan left."""
    from app.modules.subscriptions.service import require_allowance

    require_allowance(db, user_id)


def _whatsapp_status_for(whatsapp_number: str | None) -> WhatsAppStatus:
    return WhatsAppStatus.PENDING if whatsapp_number else WhatsAppStatus.NOT_REQUESTED


def _timezone(db: Session, user_id: UUID) -> str | None:
    from app.modules.auth.models import User

    user = db.get(User, user_id)
    return user.timezone if user else None


def _move_to_next(reminder: Reminder, after: datetime, tz_name: str | None) -> None:
    """A repeating reminder goes on to its next time after `after`, not done,
    with its WhatsApp message (if any) armed again for that time."""
    reminder.remind_at = next_time(reminder.repeat_start or reminder.remind_at, reminder.repeat, after, tz_name)
    reminder.completed_at = None
    reminder.whatsapp_status = _whatsapp_status_for(reminder.whatsapp_number)


def _get_owned_reminder(db: Session, user_id: UUID, reminder_id: UUID) -> Reminder:
    reminder = db.scalar(select(Reminder).where(Reminder.id == reminder_id, Reminder.user_id == user_id))
    if not reminder:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reminder not found.")
    return reminder


def _validate_track(db: Session, user_id: UUID, track_id: UUID | None) -> None:
    if track_id is None:
        return
    from app.modules.tracks.service import get_owned_track

    get_owned_track(db, user_id, track_id)


def list_reminders(
    db: Session, user_id: UUID, include_cancelled: bool = False, include_completed: bool = True
) -> list[Reminder]:
    stmt = select(Reminder).where(Reminder.user_id == user_id)
    if not include_cancelled:
        stmt = stmt.where(Reminder.status == ReminderStatus.ACTIVE)
    if not include_completed:
        stmt = stmt.where(Reminder.completed_at.is_(None))
    stmt = stmt.order_by(Reminder.remind_at)
    return list(db.scalars(stmt))


def create_reminder(db: Session, user_id: UUID, data: dict) -> Reminder:
    _validate_track(db, user_id, data.get("track_id"))
    _require_verified(db, data.get("whatsapp_number"))
    if data.get("whatsapp_number"):
        _require_allowance(db, user_id)
    reminder = Reminder(
        user_id=user_id,
        title=data["title"],
        note=data.get("note"),
        remind_at=data["remind_at"],
        whatsapp_number=data.get("whatsapp_number"),
        whatsapp_status=_whatsapp_status_for(data.get("whatsapp_number")),
        alarm_enabled=bool(data.get("alarm_enabled")),
        priority=data.get("priority") or "NORMAL",
        track_id=data.get("track_id"),
        repeat=data.get("repeat") or "NONE",
    )
    reminder.repeat_start = reminder.remind_at if reminder.repeat != "NONE" else None
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    return reminder


def get_reminder(db: Session, user_id: UUID, reminder_id: UUID) -> Reminder:
    return _get_owned_reminder(db, user_id, reminder_id)


def update_reminder(db: Session, user_id: UUID, reminder_id: UUID, fields: dict) -> Reminder:
    reminder = _get_owned_reminder(db, user_id, reminder_id)

    clear_whatsapp = fields.pop("clear_whatsapp_number", False)
    clear_track = fields.pop("clear_track", False)
    whatsapp_touched = clear_whatsapp or "whatsapp_number" in fields or "remind_at" in fields
    if fields.get("alarm_enabled") is None:
        fields.pop("alarm_enabled", None)
    if fields.get("repeat") is None:
        fields.pop("repeat", None)
    # Only a real change of time or repeat starts the count again (saving a
    # monthly "31st" reminder shown on 28 Feb mustn't make it the 28th for good).
    schedule_touched = ("remind_at" in fields and fields["remind_at"] != reminder.remind_at) or (
        "repeat" in fields and fields["repeat"] != reminder.repeat
    )
    if fields.get("track_id") is not None:
        _validate_track(db, user_id, fields["track_id"])
    if fields.get("whatsapp_number") and fields["whatsapp_number"] != reminder.whatsapp_number:
        _require_verified(db, fields["whatsapp_number"])

    for key, value in fields.items():
        setattr(reminder, key, value)
    if clear_whatsapp:
        reminder.whatsapp_number = None
    if clear_track:
        reminder.track_id = None
    if schedule_touched:
        # A new time or a new repeat starts the count again from this time.
        reminder.repeat_start = reminder.remind_at if reminder.repeat != "NONE" else None
        if reminder.repeat != "NONE":
            reminder.completed_at = None

    if whatsapp_touched and reminder.whatsapp_number:
        # Another WhatsApp message will go out: the account needs something left.
        _require_allowance(db, user_id)
    if whatsapp_touched:
        # Re-arm the WhatsApp side-channel whenever the number or time changes,
        # so an edited reminder still gets (re)sent instead of silently reusing
        # a stale SENT/FAILED status from before the edit.
        reminder.whatsapp_status = _whatsapp_status_for(reminder.whatsapp_number)

    db.commit()
    db.refresh(reminder)
    return reminder


def cancel_reminder(db: Session, user_id: UUID, reminder_id: UUID) -> Reminder:
    reminder = _get_owned_reminder(db, user_id, reminder_id)
    reminder.status = ReminderStatus.CANCELLED
    if reminder.whatsapp_status == WhatsAppStatus.PENDING:
        reminder.whatsapp_status = WhatsAppStatus.NOT_REQUESTED
    db.commit()
    db.refresh(reminder)
    return reminder


def set_completed(db: Session, user_id: UUID, reminder_id: UUID, completed: bool) -> Reminder:
    reminder = _get_owned_reminder(db, user_id, reminder_id)
    if completed and reminder.repeat != "NONE":
        # Done for this time: it moves on to the next one instead.
        _move_to_next(reminder, max(timeutil.utc_now(), reminder.remind_at), _timezone(db, user_id))
        db.commit()
        db.refresh(reminder)
        return reminder
    reminder.completed_at = datetime.now(UTC) if completed else None
    if completed and reminder.whatsapp_status == WhatsAppStatus.PENDING:
        reminder.whatsapp_status = WhatsAppStatus.NOT_REQUESTED
    db.commit()
    db.refresh(reminder)
    return reminder


def snooze(db: Session, user_id: UUID, reminder_id: UUID, minutes: int) -> Reminder:
    """Pushes the reminder `minutes` past now (or past its time, if that's later)
    and re-arms WhatsApp if a number is set."""
    reminder = _get_owned_reminder(db, user_id, reminder_id)
    if reminder.status != ReminderStatus.ACTIVE:
        raise HTTPException(status.HTTP_409_CONFLICT, "Only active reminders can be snoozed.")
    base = max(datetime.now(UTC), reminder.remind_at)
    reminder.remind_at = base + timedelta(minutes=minutes)
    reminder.completed_at = None
    reminder.whatsapp_status = _whatsapp_status_for(reminder.whatsapp_number)
    db.commit()
    db.refresh(reminder)
    return reminder


def delete_reminder(db: Session, user_id: UUID, reminder_id: UUID) -> None:
    reminder = _get_owned_reminder(db, user_id, reminder_id)
    db.delete(reminder)
    db.commit()


# Matches auto_complete_due's 30 minutes: anything later is closed, never sent.
WHATSAPP_MAX_LATE = timedelta(minutes=30)


def get_due_whatsapp_reminders(db: Session) -> list[Reminder]:
    """Used by the background worker: active reminders whose time has arrived
    and whose WhatsApp side-channel hasn't been sent yet. Never more than
    WHATSAPP_MAX_LATE late: after a pause (WHATSAPP_SENDING_ENABLED=false, or
    both servers asleep) old reminders are closed, not sent hours late."""
    now = datetime.now(UTC)
    stmt = select(Reminder).where(
        Reminder.status == ReminderStatus.ACTIVE,
        Reminder.whatsapp_status == WhatsAppStatus.PENDING,
        Reminder.completed_at.is_(None),
        Reminder.remind_at <= now,
        Reminder.remind_at > now - WHATSAPP_MAX_LATE,
    )
    return list(db.scalars(stmt))


def auto_complete_due(db: Session, whatsapp_ready: bool, now: datetime | None = None) -> int:
    """Marks reminders done once their time has passed: the notification has
    fired, so they move to the app's Done tab by themselves (and the daily
    cleanup deletes them 7 days later). A repeating reminder moves on to its
    next time instead. One still waiting for its WhatsApp
    send is left until the send has been tried, unless WhatsApp isn't set up
    or 30 minutes have gone by. Returns how many were marked."""
    now = now or datetime.now(UTC)
    due = Reminder.remind_at <= now - timedelta(minutes=1)
    stale = Reminder.remind_at <= now - timedelta(minutes=30)
    waiting = Reminder.whatsapp_status == WhatsAppStatus.PENDING
    stmt = select(Reminder).where(
        Reminder.status == ReminderStatus.ACTIVE,
        Reminder.completed_at.is_(None),
        due,
        (~waiting) | stale if whatsapp_ready else due,
    )
    reminders = list(db.scalars(stmt))
    zones: dict[UUID, str | None] = {}
    for reminder in reminders:
        if reminder.repeat != "NONE":
            # A repeating one isn't done: it moves on to its next time.
            if reminder.user_id not in zones:
                zones[reminder.user_id] = _timezone(db, reminder.user_id)
            _move_to_next(reminder, now, zones[reminder.user_id])
            continue
        reminder.completed_at = reminder.remind_at
        if reminder.whatsapp_status == WhatsAppStatus.PENDING:
            reminder.whatsapp_status = WhatsAppStatus.FAILED if whatsapp_ready else WhatsAppStatus.NOT_REQUESTED
    if reminders:
        db.commit()
    return len(reminders)


def mark_whatsapp_result(db: Session, reminder_id: UUID, sent: bool) -> None:
    reminder = db.get(Reminder, reminder_id)
    if not reminder:
        return
    reminder.whatsapp_status = WhatsAppStatus.SENT if sent else WhatsAppStatus.FAILED
    db.commit()
