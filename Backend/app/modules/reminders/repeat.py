"""Repeating reminders: when the next one is.

A repeating reminder is one row whose `remind_at` is always its next time.
Once that time has passed (or the user marks it done), it moves on to the
following one. Each time is counted from `repeat_start`, the first time,
in the user's own timezone, so "the 31st of every month" is the 30th in
April and back to the 31st in May, and 9 AM stays 9 AM across daylight saving.
"""

import calendar
from datetime import datetime, timedelta

from app.core.timeutil import zone_for

REPEATS = ("NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY")


def _add_months(start: datetime, months: int) -> datetime:
    """`start` moved by whole months; a day the month doesn't have becomes its last day."""
    month0 = start.month - 1 + months
    year, month = start.year + month0 // 12, month0 % 12 + 1
    day = min(start.day, calendar.monthrange(year, month)[1])
    return start.replace(year=year, month=month, day=day)


def occurrence(start_local: datetime, repeat: str, n: int) -> datetime:
    """The n-th time (0 = the first) of a reminder that repeats from `start_local`."""
    if repeat == "DAILY":
        return start_local + timedelta(days=n)
    if repeat == "WEEKLY":
        return start_local + timedelta(weeks=n)
    if repeat == "MONTHLY":
        return _add_months(start_local, n)
    if repeat == "YEARLY":
        return _add_months(start_local, 12 * n)
    return start_local


def next_time(start: datetime, repeat: str, after: datetime, tz_name: str | None) -> datetime:
    """The first time after `after`, in UTC terms (an aware datetime)."""
    if repeat not in REPEATS[1:]:
        return start
    zone = zone_for(tz_name)
    # Wall-clock time in the user's zone, without the zone, so adding days or
    # months keeps the clock time; the zone is put back at the end.
    local = start.astimezone(zone).replace(tzinfo=None)
    after_local = after.astimezone(zone).replace(tzinfo=None)
    if local > after_local:
        return start
    # Jump close first, so a daily reminder years old doesn't loop thousands of times.
    elapsed = (after_local - local).days
    n = {"DAILY": elapsed, "WEEKLY": elapsed // 7, "MONTHLY": elapsed // 31, "YEARLY": elapsed // 366}.get(repeat, 0)
    n = max(n - 1, 0)
    while True:
        candidate = occurrence(local, repeat, n)
        if candidate > after_local:
            return candidate.replace(tzinfo=zone)
        n += 1
