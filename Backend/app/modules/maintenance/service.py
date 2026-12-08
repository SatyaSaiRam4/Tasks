"""The daily cleanup: removes what users no longer need, never the Vault.

  * Plans (and their tasks and ticks) as soon as their end date is over in
    the user's own time zone, and plans the user deleted.
  * Tasks as soon as their own end date is over, and deleted tasks.
  * Reminders CLEANUP_AFTER_DAYS (7) after they were done (each one is marked
    done by itself when its time passes) or cancelled, and any reminder whose
    time is more than CLEANUP_AFTER_DAYS ago.
  * Vault notes VAULT_BIN_DAYS after they were put in the bin. Notes that
    are not in the bin are never touched.
  * Leftovers no one can use again: sign-in sessions that expired or were
    replaced, and email codes (sign-up, password reset, account deletion) a
    day after they expired.
  * WhatsApp send records older than 30 days that count toward nothing (while
    WhatsApp is unlimited); ones that count toward the free messages or a
    plan are kept.

Every user's ended days are finalized first, so streak points, history and
the wallet are settled before anything they were built from is removed.
"""

import logging
from datetime import timedelta

from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.core import config, timeutil
from app.modules.actions.models import Action
from app.modules.auth.models import User
from app.modules.reminders.models import Reminder, ReminderStatus
from app.modules.streaks.engine import finalize_user
from app.modules.tracks.models import Track
from app.modules.vault.models import VaultEntry
from app.modules.whatsapp.models import WhatsAppInboundLog, WhatsAppInboundSeen

logger = logging.getLogger(__name__)


def run_cleanup(db: Session) -> dict[str, int]:
    finalized = plans = tasks = 0
    for user_id in db.scalars(select(User.id)).all():
        try:
            user = db.get(User, user_id)
            if user is not None:
                finalize_user(db, user)
                finalized += 1
                # Ended plans and tasks: their last day is over where the user
                # lives (and was just settled into the streak above).
                today = timeutil.local_today(user.timezone)
                plans += db.execute(
                    delete(Track).where(
                        Track.user_id == user.id, or_(Track.end_date < today, Track.deleted_at.is_not(None))
                    )
                ).rowcount
                tasks += db.execute(
                    delete(Action).where(
                        Action.user_id == user.id, or_(Action.end_date < today, Action.deleted_at.is_not(None))
                    )
                ).rowcount
                db.commit()
        except Exception:  # one user's failure must not stop the cleanup
            db.rollback()
            logger.exception("Finalizing user %s before cleanup failed", user_id)

    now = timeutil.utc_now()
    cutoff = now - timedelta(days=config.CLEANUP_AFTER_DAYS)
    reminders = db.execute(
        delete(Reminder).where(
            or_(
                Reminder.completed_at < cutoff,
                Reminder.remind_at < cutoff,
                (Reminder.status == ReminderStatus.CANCELLED) & (Reminder.updated_at < cutoff),
            )
        )
    ).rowcount
    bin_cutoff = now - timedelta(days=config.VAULT_BIN_DAYS)
    notes = db.execute(delete(VaultEntry).where(VaultEntry.deleted_at < bin_cutoff)).rowcount
    # Sessions and codes that can never be used again.
    from app.modules.auth.models import AccountDeletionCode, EmailVerificationCode, PasswordResetCode, RefreshSession
    from app.modules.subscriptions.models import WhatsAppUsage

    day_ago = now - timedelta(days=1)
    sessions = db.execute(
        delete(RefreshSession).where(or_(RefreshSession.expires_at < now, RefreshSession.revoked_at < day_ago))
    ).rowcount
    codes = sum(
        db.execute(delete(model).where(model.expires_at < day_ago)).rowcount
        for model in (PasswordResetCode, EmailVerificationCode, AccountDeletionCode)
    )
    sends = db.execute(
        delete(WhatsAppUsage).where(
            WhatsAppUsage.counted.is_(False), WhatsAppUsage.created_at < now - timedelta(days=30)
        )
    ).rowcount
    # The WhatsApp webhook log is only for diagnosis: keep a week.
    db.execute(delete(WhatsAppInboundLog).where(WhatsAppInboundLog.received_at < now - timedelta(days=7)))
    db.execute(delete(WhatsAppInboundSeen).where(WhatsAppInboundSeen.received_at < now - timedelta(days=7)))
    db.commit()
    # Checkouts left unpaid for a day (payment records themselves are kept).
    from app.modules.subscriptions.service import expire_abandoned

    abandoned = expire_abandoned(db)
    result = {
        "users_finalized": finalized,
        "plans_deleted": plans,
        "tasks_deleted": tasks,
        "reminders_deleted": reminders,
        "bin_notes_deleted": notes,
        "sessions_deleted": sessions,
        "codes_deleted": codes,
        "whatsapp_records_deleted": sends,
        "checkouts_expired": abandoned,
    }
    logger.info("Daily cleanup: %s", result)
    return result
