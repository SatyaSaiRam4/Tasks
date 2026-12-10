"""Voice assistant: spoken text in, a reminder or goal DRAFT, or a screen to open, out.

This endpoint never creates, changes or deletes anything. The app shows a
draft and, once the person confirms it, saves it with the existing create
APIs; for "navigate" it just opens the screen.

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
      "intent": "reminder" | "goal" | "navigate" | "unknown",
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
      "navigate": {                       null unless intent == "navigate"
        "screen": "home" | "goals" | "reminders" | "vault" | "profile"      (the 5 tabs)
                | "news" | "streak" | "badges" | "find_friend"
                | "settings"          notifications, alarms, sound, theme, language, Melo on Home,
                                      public profile/privacy, log out (only opens Settings)
                | "why_memo" | "change_password" | "delete_account" | "wallet" | "whatsapp_plan"
                | "new_reminder"      reminder editor; `text` = what to be reminded about
                                      (said without a time), else null
                | "new_goal"          goal editor; `text` = the goal's name (said without a
                                      length or habits), else null
                | "new_note"          Vault note editor; `text` = the note content as said
                                      (without the command words), else null
                | "new_habit"         add a daily habit to a goal; `text` = the habit,
                                      `query` = words of the goal's name; each null if not said
                | "goal",             one existing goal, named by `query`
        "query": str | null,              only for "goal" and "new_habit": words of a goal's name
                                          (<= 80 chars) for the app to match against the
                                          person's goals
        "text": str | null                only for new_reminder / new_goal / new_note / new_habit:
                                          what to fill in the editor (<= 500 chars, trimmed).
                                          Titles start with a capital (reminder <= 200,
                                          goal <= 80, habit <= 60); note text is left as said
      } | null,
      "reply": str,                       one short sentence for Melo to say, in `lang`
                                          (Telugu script for "te")
      "source": "ai" | "rules"            Gemini, or the built-in rules parser
    }

Errors: 401 without a valid token, 422 for a bad body, 429 over the limit
(20 a minute, 200 a day per account; Retry-After header).

Which wins: a reminder said with a time, or a goal said with a length or
habits (or "every day"), is a draft, even if it mentions a screen ("remind
me to change my password tomorrow at 9 am" is a reminder). Said without
those details, it opens new_reminder / new_goal with `text` filled in
("remind me to call mom", "create a goal learn guitar"). Account and money
asks (delete account, log out, change password, wallet, WhatsApp plan) are
only ever "navigate". A time with nothing to do ("remind me tomorrow") is a
draft titled "Reminder" ("రిమైండర్" in Telugu).

Time rules: a time without a date that has already passed today means
tomorrow; "tomorrow" without a time means 09:00; "in 2 hours" counts from
`now`.

Speed: a short, plain "open X" (no time, nothing to fill in) is answered by
the rules parser at once, without Gemini. Gemini gets at most ~6 seconds
(thinking off); slower, failing or invalid answers fall back to the rules
parser.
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
