from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, StringConstraints, field_validator

# Limits mirror the create APIs the app posts the confirmed draft to:
# ReminderCreate.title <= 200, TrackCreate.name <= 80, ActionCreate.title <= 200
# (habits are kept shorter so they fit on a goal tile).
REMINDER_TITLE_MAX = 200
GOAL_TITLE_MAX = 80
HABIT_MAX = 60
MAX_HABITS = 5
DEFAULT_GOAL_DAYS = 30
MAX_GOAL_DAYS = 365


class ParseRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    # The phone's local time, ISO 8601 with its UTC offset, e.g. 2026-12-10T18:05:00+05:30.
    now: datetime
    lang: Literal["te", "en"] = "en"

    @field_validator("now")
    @classmethod
    def _needs_offset(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("now must include a UTC offset, e.g. 2026-12-10T18:05:00+05:30.")
        return value


class ReminderDraft(BaseModel):
    title: str  # -> ReminderCreate.title
    remind_at: datetime  # -> ReminderCreate.remind_at (same UTC offset as the request's `now`)
    repeat: Literal["NONE", "DAILY", "WEEKLY"] = "NONE"  # -> ReminderCreate.repeat


class GoalDraft(BaseModel):
    title: str  # -> TrackCreate.name
    days: int  # length of the goal; end_date = start_date + days - 1
    start_date: date  # -> TrackCreate.start_date (the phone's local date)
    end_date: date  # -> TrackCreate.end_date
    habits: list[str]  # each -> POST /tracks/{id}/actions {"title": habit} (daily by default)


Screen = Literal[
    "home",
    "goals",
    "reminders",
    "vault",
    "profile",
    "news",
    "streak",
    "badges",
    "find_friend",
    "settings",
    "why_memo",
    "change_password",
    "delete_account",
    "wallet",
    "whatsapp_plan",
    "new_goal",
    "new_reminder",
    "new_note",
    "new_habit",
    "goal",
]
SCREENS: tuple[str, ...] = Screen.__args__
QUERY_MAX = 80
NAV_TEXT_MAX = 500
# Screens whose editor can be opened with `text` already filled in.
PREFILL_SCREENS = ("new_reminder", "new_goal", "new_note", "new_habit")
# Screens that take `query` (words of one of the person's goal names).
QUERY_SCREENS = ("goal", "new_habit")


class NavigateDraft(BaseModel):
    screen: Screen
    query: str | None = None  # only for "goal" / "new_habit": words of a goal's name, matched by the app
    text: str | None = None  # only for PREFILL_SCREENS: what to fill in the editor

    @field_validator("text")
    @classmethod
    def _trim_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()[:NAV_TEXT_MAX].strip()
        return value or None


class ParseResponse(BaseModel):
    intent: Literal["reminder", "goal", "navigate", "unknown"]
    reminder: ReminderDraft | None = None
    goal: GoalDraft | None = None
    navigate: NavigateDraft | None = None
    reply: str
    source: Literal["ai", "rules"]
