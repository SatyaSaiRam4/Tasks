"""Repeating reminders: the next time is worked out in the user's own
timezone from the first time, and a passed or ticked one moves on instead of
being done."""

from datetime import UTC, datetime, timedelta

from app.modules.reminders.repeat import next_time
from app.modules.reminders.service import auto_complete_due

from .conftest import register

API = "/api/v1"


def test_monthly_keeps_the_31st_when_the_month_has_one():
    start = datetime(2026, 1, 31, 9, 0, tzinfo=UTC)
    feb = next_time(start, "MONTHLY", datetime(2026, 2, 1, tzinfo=UTC), "UTC")
    assert feb == datetime(2026, 2, 28, 9, 0, tzinfo=UTC)
    mar = next_time(start, "MONTHLY", feb, "UTC")
    assert mar == datetime(2026, 3, 31, 9, 0, tzinfo=UTC)


def test_yearly_birthday_on_29_february():
    start = datetime(2028, 2, 29, 8, 0, tzinfo=UTC)
    assert next_time(start, "YEARLY", start, "UTC") == datetime(2029, 2, 28, 8, 0, tzinfo=UTC)
    assert next_time(start, "YEARLY", datetime(2031, 6, 1, tzinfo=UTC), "UTC") == datetime(2032, 2, 29, 8, 0, tzinfo=UTC)


def test_daily_keeps_the_local_clock_time_across_daylight_saving():
    # 9 AM in London: 08:00 UTC in summer, 09:00 UTC in winter.
    start = datetime(2026, 10, 24, 8, 0, tzinfo=UTC)
    nxt = next_time(start, "DAILY", datetime(2026, 10, 25, 12, 0, tzinfo=UTC), "Europe/London")
    assert nxt.astimezone(UTC) == datetime(2026, 10, 26, 9, 0, tzinfo=UTC)


def test_weekly_far_in_the_past_jumps_to_the_next_one():
    start = datetime(2020, 1, 6, 7, 30, tzinfo=UTC)  # a Monday
    nxt = next_time(start, "WEEKLY", datetime(2026, 10, 7, tzinfo=UTC), "UTC")
    assert nxt == datetime(2026, 10, 12, 7, 30, tzinfo=UTC)


def test_a_passed_repeating_reminder_moves_on_instead_of_being_done(client, clock, db):
    auth, _ = register(client, tz="Asia/Kolkata")
    soon = clock.now + timedelta(hours=1)
    body = {"title": "Pay rent", "remind_at": soon.isoformat(), "repeat": "MONTHLY", "whatsapp_number": None}
    r = client.post(f"{API}/reminders", json=body, headers=auth).json()
    assert r["repeat"] == "MONTHLY" and r["repeat_start"] is not None

    auto_complete_due(db, whatsapp_ready=False, now=clock.now + timedelta(hours=2))
    db.expire_all()
    again = client.get(f"{API}/reminders/{r['id']}", headers=auth).json()
    assert again["completed_at"] is None and again["status"] == "ACTIVE"
    assert datetime.fromisoformat(again["remind_at"]) == soon.replace(month=soon.month + 1)


def test_ticking_a_repeating_reminder_moves_it_to_next_time(client, clock):
    auth, _ = register(client)
    at = clock.now + timedelta(hours=3)
    r = client.post(f"{API}/reminders", json={"title": "Water plants", "remind_at": at.isoformat(), "repeat": "DAILY"}, headers=auth).json()
    done = client.post(f"{API}/reminders/{r['id']}/complete", headers=auth).json()
    assert done["completed_at"] is None
    assert datetime.fromisoformat(done["remind_at"]) == at + timedelta(days=1)


def test_turning_repeat_off_makes_it_a_one_off_again(client, clock, db):
    auth, _ = register(client)
    at = clock.now + timedelta(hours=1)
    r = client.post(f"{API}/reminders", json={"title": "Gym", "remind_at": at.isoformat(), "repeat": "WEEKLY"}, headers=auth).json()
    off = client.patch(f"{API}/reminders/{r['id']}", json={"repeat": "NONE"}, headers=auth).json()
    assert off["repeat"] == "NONE" and off["repeat_start"] is None
    auto_complete_due(db, whatsapp_ready=False, now=clock.now + timedelta(hours=2))
    db.expire_all()
    assert client.get(f"{API}/reminders/{r['id']}", headers=auth).json()["completed_at"] is not None


def test_editing_only_the_title_keeps_the_monthly_day(client, clock, db):
    auth, _ = register(client)
    first = datetime(2026, 10, 31, 9, 0, tzinfo=UTC)
    r = client.post(f"{API}/reminders", json={"title": "Bill", "remind_at": first.isoformat(), "repeat": "MONTHLY"}, headers=auth).json()
    auto_complete_due(db, whatsapp_ready=False, now=first + timedelta(hours=1))
    db.expire_all()
    nov = client.get(f"{API}/reminders/{r['id']}", headers=auth).json()
    assert datetime.fromisoformat(nov["remind_at"]) == datetime(2026, 11, 30, 9, 0, tzinfo=UTC)
    # The app sends the time back unchanged with a new title.
    client.patch(f"{API}/reminders/{r['id']}", json={"title": "Card bill", "remind_at": nov["remind_at"], "repeat": "MONTHLY"}, headers=auth)
    auto_complete_due(db, whatsapp_ready=False, now=datetime(2026, 11, 30, 10, 0, tzinfo=UTC))
    db.expire_all()
    dec = client.get(f"{API}/reminders/{r['id']}", headers=auth).json()
    assert datetime.fromisoformat(dec["remind_at"]) == datetime(2026, 12, 31, 9, 0, tzinfo=UTC)
