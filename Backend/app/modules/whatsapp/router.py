import json
import logging
from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from app.core import rate_limit
from app.core.config import MSG91_INBOUND_SECRET
from app.core.deps import get_current_user
from app.db.session import get_db
from app.modules.auth.models import User

from . import service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/whatsapp", tags=["whatsapp"])


class VerifyIn(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def phone_ok(cls, value: str) -> str:
        phone = service.normalize(value)
        if not phone:
            raise ValueError("Enter a WhatsApp number in international format, e.g. +919876543210.")
        return phone


class StatusOut(BaseModel):
    phone: str
    status: str  # NONE, PENDING (asked, inside the 1-minute window), EXPIRED, VERIFIED or STOPPED
    asked_at: datetime | None = None
    expires_at: datetime | None = None
    refusals_today: int = 0
    try_again_at: datetime | None = None
    business_number: str = ""
    last_reply: str | None = None
    last_reply_at: datetime | None = None


@router.post("/verify", response_model=StatusOut)
def verify(payload: VerifyIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Sends the number the "reply YES to allow Memo reminders" message (3 times a day at most)."""
    rate_limit.hit(f"wa-verify:{current_user.id}", limit=10, window_seconds=3600)
    rate_limit.hit(f"wa-verify-phone:{payload.phone}", limit=6, window_seconds=24 * 3600)
    return service.ask_permission(db, current_user, payload.phone)


@router.get("/status", response_model=StatusOut)
def contact_status(phone: str = Query(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    normalized = service.normalize(phone)
    if not normalized:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Invalid number.")
    return service.describe(db, normalized)


@router.get("/inbound")
def inbound_check() -> dict:
    """Answers a plain GET, so a provider checking the webhook address sees it's up."""
    return {"ok": True}


@router.post("/inbound")
async def inbound(request: Request, background: BackgroundTasks, token: str = Query(default=""), db: Session = Depends(get_db)):
    """MSG91 (Webhook (New), event "On Inbound Report Received") forwards
    incoming WhatsApp messages and button taps here. The secret comes in the
    URL (?token=...) or a custom header (x-memo-token). Always answers 200:
    MSG91 pauses a webhook after any 4XX. Every message that isn't YES or
    STOP gets a short automatic answer, sent right after this has answered."""
    given = token or request.headers.get("x-memo-token", "")
    raw = await request.body()
    secrets_ = [s.strip() for s in MSG91_INBOUND_SECRET.split(",") if s.strip()]  # "new,old" during a rotation
    if not service.token_matches(given, secrets_):
        # Logged (and kept in the inbound log), so a missing or wrong secret is easy to spot.
        reason = "MSG91_INBOUND_SECRET is not set on the server" if not secrets_ else "wrong token in the webhook URL or header"
        logger.warning("WhatsApp inbound refused: %s", reason)
        service.log_call(db, False, f"refused: {reason}", raw)
        return {"ok": False}
    try:
        payload = json.loads(raw or b"{}")
    except ValueError:
        form = await request.form()
        payload = dict(form)
    found = service.messages_from(payload, with_ids=True)
    # A message another server (or an earlier delivery) already handled is skipped.
    results = [
        service.handle_inbound(db, sender, text) if service.first_time(db, message_id) else "duplicate: already handled"
        for sender, text, message_id in found
    ]
    messages = [(sender, text) for sender, text, _ in found]
    for (sender, text), result in zip(messages, results):
        phone = service.normalize(sender)
        if result == "ignored: not YES or STOP" and phone and (text or "").strip():
            service.note_auto_reply(db, phone)
            background.add_task(service.send_auto_reply, phone, db.get_bind())
    summary = [{"from": service.mask(service.normalize(s)), "text": (t or "")[:30], "result": r} for (s, t), r in zip(messages, results)]
    keys = sorted(payload.keys()) if isinstance(payload, dict) else f"list[{len(payload)}]"
    service.recent.appendleft({"at": datetime.now(UTC).isoformat(), "keys": keys, "messages": summary})
    logger.info("WhatsApp inbound: %s (payload keys %s)", summary, keys)
    service.log_call(db, True, json.dumps(summary, ensure_ascii=False), raw)
    return {"ok": True, "results": results}


@router.get("/inbound/recent")
def recent_inbound(current_user: User = Depends(get_current_user)):
    """Admins: the last webhook calls (numbers masked), to check MSG91 is forwarding replies."""
    if current_user.role != "ADMIN" and getattr(current_user.role, "value", None) != "ADMIN":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admins only.")
    return {"secret_set": bool(MSG91_INBOUND_SECRET), "calls": list(service.recent)}
