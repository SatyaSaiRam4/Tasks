"""Voice assistant: spoken text in, a reminder or goal DRAFT out.

This endpoint never creates anything. The app shows the draft, and after the
person confirms it, saves it with the existing create APIs.

POST /api/v1/assistant/parse   (Bearer access token required)

Request
    {
      "text": str,          1..500 characters after trimming (what the phone heard)
      "now":  str,          the phone's local time, ISO 8601 WITH offset,
                            e.g. "2026-12-10T18:05:00+05:30" (no offset -> 422)
      "lang": "te" | "en"   optional, default "en"; the language of `reply`
    }

Response 200
    {
      "intent": "reminder" | "goal" | "unknown",
      "reminder": {                       null unless intent == "reminder"
        "title": str,                     1..200 chars           -> ReminderCreate.title
        "remind_at": str,                 ISO 8601, same offset as `now`, always after `now`
                                                                 -> ReminderCreate.remind_at
        "repeat": "NONE" | "DAILY" | "WEEKLY"                    -> ReminderCreate.repeat
      } | null,
      "goal": {                           null unless intent == "goal"
        "title": str,                     1..80 chars            -> TrackCreate.name
        "days": int,                      1..365, default 30
        "start_date": "YYYY-MM-DD",       the phone's local date -> TrackCreate.start_date
        "end_date": "YYYY-MM-DD",         start_date + days - 1  -> TrackCreate.end_date
        "habits": [str]                   0..5 items, each 1..60 chars; each one ->
                                          POST /api/v1/tracks/{id}/actions {"title": habit}
                                          (repeat_type defaults to DAILY)
      } | null,
      "reply": str,                       one short sentence for Melo to say, in `lang`
                                          (Telugu script for "te")
      "source": "ai" | "rules"            Gemini, or the built-in rules parser
    }

Errors: 401 without a valid token, 422 for a bad body, 429 over the limit
(20 a minute, 200 a day per account; Retry-After header).

Time rules: a time without a date that has already passed today means
tomorrow; "tomorrow" without a time means 09:00; "in 2 hours" counts from
`now`; a reminder with no time at all is set an hour from `now` (on a
5-minute mark) so the person can adjust it on the confirm screen.
"""

from fastapi import APIRouter, Depends

from app.core import rate_limit
from app.core.deps import get_current_user
from app.modules.auth.models import User

from . import service
from .schemas import ParseRequest, ParseResponse

router = APIRouter(prefix="/assistant", tags=["assistant"])

PER_MINUTE = 20
PER_DAY = 200


@router.post("/parse", response_model=ParseResponse)
def parse(payload: ParseRequest, current_user: User = Depends(get_current_user)):
    rate_limit.hit(f"assistant-min:{current_user.id}", limit=PER_MINUTE, window_seconds=60)
    rate_limit.hit(f"assistant-day:{current_user.id}", limit=PER_DAY, window_seconds=24 * 3600)
    return service.parse(payload.text, payload.now, payload.lang)
