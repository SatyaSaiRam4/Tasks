"""Voice assistant: spoken text becomes a reminder / goal draft (nothing is created).

No test touches the network: Gemini is replaced with an httpx.MockTransport.
"""

import json
import logging
from datetime import datetime

import httpx
import pytest

from app.core import config
from app.modules.assistant import service
from app.modules.assistant.service import parse_rules

API = "/api/v1/assistant/parse"
NOW = datetime.fromisoformat("2026-12-10T18:05:00+05:30")  # a Thursday evening in India
NOW_ISO = "2026-12-10T18:05:00+05:30"
FAKE_KEY = "test-gemini-key-123"


@pytest.fixture(autouse=True)
def _no_real_gemini(monkeypatch):
    """Rules only unless a test opts in, even if a real key is in the environment."""
    monkeypatch.setattr(config, "GEMINI_API_KEY", None)
    monkeypatch.setattr(config, "GEMINI_MODEL", "gemini-2.5-flash")
    monkeypatch.setattr(service, "_transport", None)


def at(text: str, lang: str = "en"):
    return parse_rules(text, NOW, lang)


# ---------------------------------------------------------------------------
# Rules parser
# ---------------------------------------------------------------------------


def test_time_later_today():
    r = at("Remind me to call Amma at 7 pm")
    assert r.intent == "reminder" and r.source == "rules" and r.goal is None
    assert r.reminder.title == "Call Amma"
    assert r.reminder.remind_at.isoformat() == "2026-12-10T19:00:00+05:30"
    assert r.reminder.repeat == "NONE"
    assert r.reply == "Okay! I'll remind you to call Amma today at 7 PM."


def test_tomorrow_with_time_and_minutes():
    r = at("remind me to call Amma tomorrow at 7:30am")
    assert r.reminder.title == "Call Amma"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T07:30:00+05:30"
    assert "tomorrow at 7:30 AM" in r.reply


def test_tomorrow_without_time_is_nine():
    r = at("remind me tomorrow to pay the electricity bill")
    assert r.reminder.title == "Pay the electricity bill"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T09:00:00+05:30"


def test_past_time_rolls_over_to_tomorrow():
    r = at("remind me to buy milk at 5pm")  # it's already 18:05
    assert r.reminder.remind_at.isoformat() == "2026-12-11T17:00:00+05:30"
    assert r.reminder.remind_at > NOW


def test_bare_hour_picks_the_next_sensible_time():
    assert at("call Ravi at 9").reminder.remind_at.isoformat() == "2026-12-10T21:00:00+05:30"
    r = at("set a reminder for doctor appointment at 6")
    assert r.reminder.title == "Doctor appointment"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T18:00:00+05:30"  # 6 PM, today's has passed
    assert "about Doctor appointment" in r.reply


def test_in_n_hours_and_minutes():
    r = at("remind me in 2 hours to drink water")
    assert r.reminder.title == "Drink water"
    assert r.reminder.remind_at.isoformat() == "2026-12-10T20:05:00+05:30"
    assert at("remind me in half an hour to check the oven").reminder.remind_at.isoformat() == ("2026-12-10T18:35:00+05:30")


def test_twenty_four_hour_clock_and_every_day():
    assert at("remind me at 18:30 to go to the gym").reminder.remind_at.isoformat() == "2026-12-10T18:30:00+05:30"
    r = at("remind me to take pills every day at 8 am")
    assert r.reminder.title == "Take pills" and r.reminder.repeat == "DAILY"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T08:00:00+05:30"
    assert "every day at 8 AM" in r.reply


def test_no_time_is_an_hour_from_now():
    r = at("remind me to stretch")
    assert r.reminder.title == "Stretch"
    assert r.reminder.remind_at.isoformat() == "2026-12-10T19:05:00+05:30"


def test_keeps_the_phones_offset():
    now = datetime.fromisoformat("2026-12-10T08:00:00-05:00")
    r = parse_rules("remind me to walk the dog at 9 am", now, "en")
    assert r.reminder.remind_at.isoformat() == "2026-12-10T09:00:00-05:00"


def test_romanized_telugu_mix():
    r = at("repu sayantram 7 ki amma ki call cheyyali gurthu cheyyi", "te")
    assert r.intent == "reminder"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T19:00:00+05:30"
    assert "gurthu" not in r.reminder.title.lower() and "7" not in r.reminder.title
    assert r.reply.startswith("సరే! రేపు సాయంత్రం 7 గంటలకు")


def test_goals():
    r = at("add goal read more books")
    assert r.intent == "goal" and r.reminder is None
    assert (r.goal.title, r.goal.days, r.goal.habits) == ("Read more books", 30, [])
    assert r.goal.start_date.isoformat() == "2026-12-10" and r.goal.end_date.isoformat() == "2027-01-08"

    r = at("goal: meditate for 21 days")
    assert (r.goal.title, r.goal.days) == ("Meditate", 21)
    assert r.goal.end_date.isoformat() == "2026-12-30"

    r = at("new goal learn guitar for 3 weeks with habits practice chords, watch one lesson")
    assert (r.goal.title, r.goal.days) == ("Learn guitar", 21)
    assert r.goal.habits == ["Practice chords", "Watch one lesson"]
    assert r.reply == 'Great! New goal "Learn guitar" for 21 days with 2 daily habits.'


def test_i_want_to_every_day_is_a_goal_with_that_habit():
    r = at("I want to walk every day")
    assert r.intent == "goal"
    assert r.goal.title == "Walk" and r.goal.habits == ["Walk"] and r.goal.days == 30


def test_unknown_with_hint_in_both_languages():
    r = at("what's the weather like")
    assert r.intent == "unknown" and r.reminder is None and r.goal is None
    assert "remind" in r.reply.lower()
    te = at("what's the weather like", "te")
    assert te.intent == "unknown"
    assert any("ఀ" <= ch <= "౿" for ch in te.reply)


def test_telugu_replies_for_reminder_and_goal():
    r = at("remind me to call Amma at 7 pm", "te")
    assert r.reply.startswith("సరే! ఈ రోజు సాయంత్రం 7 గంటలకు")
    g = at("new goal walk daily", "te")
    assert g.intent == "goal" and "లక్ష్యం" in g.reply and "30" in g.reply


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------


def test_requires_sign_in(client):
    res = client.post(API, json={"text": "remind me to call Amma at 7 pm", "now": NOW_ISO})
    assert res.status_code == 401


def test_endpoint_returns_a_draft_and_creates_nothing(client, auth):
    res = client.post(API, json={"text": "  remind me to call Amma at 7 pm  ", "now": NOW_ISO}, headers=auth)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["intent"] == "reminder" and body["source"] == "rules" and body["goal"] is None
    assert body["reminder"] == {"title": "Call Amma", "remind_at": "2026-12-10T19:00:00+05:30", "repeat": "NONE"}
    assert body["reply"]
    assert client.get("/api/v1/reminders", headers=auth).json() == []
    assert client.get("/api/v1/tracks", headers=auth).json() == []


def test_endpoint_goal_dates_line_up_with_track_create(client, auth):
    res = client.post(API, json={"text": "goal: meditate for 21 days", "now": NOW_ISO, "lang": "te"}, headers=auth)
    goal = res.json()["goal"]
    assert goal == {
        "title": "Meditate",
        "days": 21,
        "start_date": "2026-12-10",
        "end_date": "2026-12-30",
        "habits": [],
    }
    # The draft posts straight into the real create API.
    created = client.post(
        "/api/v1/tracks",
        json={"name": goal["title"], "start_date": goal["start_date"], "end_date": goal["end_date"]},
        headers=auth,
    )
    assert created.status_code == 201, created.text
    assert created.json()["total_days"] == 21


def test_endpoint_validation(client, auth):
    assert client.post(API, json={"text": "   ", "now": NOW_ISO}, headers=auth).status_code == 422
    assert client.post(API, json={"text": "x" * 501, "now": NOW_ISO}, headers=auth).status_code == 422
    no_offset = client.post(API, json={"text": "remind me at 7 pm to eat", "now": "2026-12-10T18:05:00"}, headers=auth)
    assert no_offset.status_code == 422
    bad_lang = client.post(API, json={"text": "hi", "now": NOW_ISO, "lang": "fr"}, headers=auth)
    assert bad_lang.status_code == 422


def test_rate_limited_per_user(client, auth):
    for _ in range(20):
        assert client.post(API, json={"text": "hello", "now": NOW_ISO}, headers=auth).status_code == 200
    res = client.post(API, json={"text": "hello", "now": NOW_ISO}, headers=auth)
    assert res.status_code == 429 and "Retry-After" in res.headers


# ---------------------------------------------------------------------------
# Gemini
# ---------------------------------------------------------------------------


def gemini_reply(payload) -> dict:
    text = payload if isinstance(payload, str) else json.dumps(payload)
    return {"candidates": [{"content": {"role": "model", "parts": [{"text": text}]}}]}


@pytest.fixture
def gemini(monkeypatch):
    """Turns Gemini on against a fake server. Set .response / .error; read .requests."""

    class Fake:
        def __init__(self):
            self.response: httpx.Response | None = None
            self.error: Exception | None = None
            self.requests: list[httpx.Request] = []

    fake = Fake()

    def handler(request: httpx.Request) -> httpx.Response:
        fake.requests.append(request)
        if fake.error:
            raise fake.error
        return fake.response

    monkeypatch.setattr(config, "GEMINI_API_KEY", FAKE_KEY)
    monkeypatch.setattr(service, "_transport", httpx.MockTransport(handler))
    return fake


def test_gemini_good_json_and_key_sent_as_header(gemini):
    gemini.response = httpx.Response(
        200,
        json=gemini_reply({"intent": "reminder", "title": "  అమ్మకి కాల్ చేయాలి ", "remind_at": "2026-12-11T19:00:00+05:30"}),
    )
    r = service.parse("repu sayantram 7 ki amma ki call cheyyali gurthu cheyyi", NOW, "te")
    assert r.source == "ai" and r.intent == "reminder"
    assert r.reminder.title == "అమ్మకి కాల్ చేయాలి"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T19:00:00+05:30"
    assert r.reply.startswith("సరే! రేపు సాయంత్రం 7 గంటలకు")

    (req,) = gemini.requests
    assert req.method == "POST"
    assert str(req.url) == ("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent")
    assert req.headers["x-goog-api-key"] == FAKE_KEY
    assert FAKE_KEY not in str(req.url)
    body = json.loads(req.content)
    assert body["generationConfig"]["responseMimeType"] == "application/json"
    assert body["generationConfig"]["responseSchema"]["properties"]["intent"]["enum"] == ["reminder", "goal", "navigate", "unknown"]
    assert body["generationConfig"]["temperature"] <= 0.2
    assert NOW_ISO in body["systemInstruction"]["parts"][0]["text"]
    assert body["contents"][0]["parts"][0]["text"].startswith("repu sayantram")


def test_gemini_goal_is_clamped(gemini):
    gemini.response = httpx.Response(
        200,
        json=gemini_reply(
            {"intent": "goal", "title": "Get fit " * 30, "days": 9000, "habits": ["Walk", "walk", "", "x" * 200] + list("abcdef")}
        ),
    )
    r = service.parse("I want to get fit", NOW, "en")
    assert r.source == "ai" and r.intent == "goal"
    assert len(r.goal.title) <= 80 and r.goal.days == 365
    assert len(r.goal.habits) == 5 and r.goal.habits[0] == "Walk"
    assert all(1 <= len(h) <= 60 for h in r.goal.habits)


def test_gemini_garbage_falls_back_to_rules(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply("this is not json {"))
    r = service.parse("remind me to call Amma at 7 pm", NOW, "en")
    assert r.source == "rules" and r.reminder.title == "Call Amma"


def test_gemini_wrong_shape_falls_back_to_rules(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "delete_everything"}))
    assert service.parse("remind me to call Amma at 7 pm", NOW, "en").source == "rules"
    gemini.response = httpx.Response(200, json={"promptFeedback": {"blockReason": "OTHER"}})
    assert service.parse("remind me to call Amma at 7 pm", NOW, "en").source == "rules"


@pytest.mark.parametrize("status", [429, 404, 500, 503])
def test_gemini_http_errors_fall_back_to_rules(gemini, status):
    gemini.response = httpx.Response(status, json={"error": {"code": status}})
    r = service.parse("remind me to call Amma at 7 pm", NOW, "en")
    assert r.source == "rules" and r.intent == "reminder"


def test_gemini_timeout_falls_back_to_rules(gemini):
    gemini.error = httpx.ReadTimeout("slow")
    assert service.parse("remind me to call Amma at 7 pm", NOW, "en").source == "rules"


def test_gemini_past_time_is_rejected(gemini):
    gemini.response = httpx.Response(
        200, json=gemini_reply({"intent": "reminder", "title": "Call Amma", "remind_at": "2026-12-10T17:00:00+05:30"})
    )
    r = service.parse("remind me to call Amma at 7 pm", NOW, "en")
    assert r.source == "rules"
    assert r.reminder.remind_at.isoformat() == "2026-12-10T19:00:00+05:30"


def test_gemini_time_in_another_offset_is_converted(gemini):
    gemini.response = httpx.Response(
        200, json=gemini_reply({"intent": "reminder", "title": "Call Amma", "remind_at": "2026-12-10T13:30:00Z"})
    )
    r = service.parse("remind me to call Amma at 7 pm", NOW, "en")
    assert r.source == "ai" and r.reminder.remind_at.isoformat() == "2026-12-10T19:00:00+05:30"


def test_gemini_unknown(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "unknown"}))
    r = service.parse("tell me a joke", NOW, "en")
    assert r.source == "ai" and r.intent == "unknown" and r.reply


def test_endpoint_uses_gemini_and_logs_no_text_or_key(client, auth, gemini, caplog):
    gemini.response = httpx.Response(503)
    secret_words = "remind me to visit the secret clinic at 7 pm"
    with caplog.at_level(logging.DEBUG):
        res = client.post(API, json={"text": secret_words, "now": NOW_ISO}, headers=auth)
    assert res.status_code == 200 and res.json()["source"] == "rules"
    assert len(gemini.requests) == 1
    logged = caplog.text
    assert "assistant parse" in logged
    assert "secret clinic" not in logged and FAKE_KEY not in logged


# ---------------------------------------------------------------------------
# Navigation
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("text", "screen"),
    [
        ("open settings", "settings"),
        ("turn on dark mode", "settings"),
        ("change the notification sound", "settings"),
        ("change app language", "settings"),
        ("hide Melo on home", "settings"),
        ("make my profile private", "settings"),
        ("open my goals", "goals"),
        ("my reminders", "reminders"),
        ("show my reminder list", "reminders"),
        ("go home", "home"),
        ("open vault", "vault"),
        ("my profile", "profile"),
        ("show me the news", "news"),
        ("news chupinchu", "news"),
        ("varthalu", "news"),
        ("వార్తలు", "news"),
        ("show my streak", "streak"),
        ("my badges", "badges"),
        ("find a friend", "find_friend"),
        ("search user by id", "find_friend"),
        ("why memo", "why_memo"),
        ("write a diary entry", "new_note"),
        ("new voice note", "new_note"),
        ("create a goal", "new_goal"),
        ("I want to create a goal", "new_goal"),
        ("add a reminder", "new_reminder"),
        ("remind me", "new_reminder"),
        ("set an alarm", "new_reminder"),
        ("సెట్టింగ్స్ తెరువు", "settings"),
    ],
)
def test_rules_open_screens(text, screen):
    r = at(text)
    assert r.intent == "navigate", (text, r)
    assert r.navigate.screen == screen and r.navigate.query is None
    assert r.reminder is None and r.goal is None and r.reply


@pytest.mark.parametrize(
    ("text", "screen"),
    [
        ("delete my account", "delete_account"),
        ("account delete cheyyi", "delete_account"),
        ("log out", "settings"),
        ("sign me out please", "settings"),
        ("లాగ్ అవుట్", "settings"),
        ("change my password", "change_password"),
        ("change password tomorrow at 9", "change_password"),  # no "remind me": still only opens the screen
        ("show my wallet", "wallet"),
        ("redeem my points", "wallet"),
        ("send money to my account", "wallet"),
        ("buy the whatsapp plan", "whatsapp_plan"),
    ],
)
def test_risky_asks_only_navigate(text, screen):
    for lang in ("en", "te"):
        r = at(text, lang)
        assert r.intent == "navigate" and r.navigate.screen == screen, (text, r)
        assert r.reminder is None and r.goal is None


def test_open_one_goal_by_name():
    for text in ("open my fitness goal", "naa fitness goal open cheyyi", "show the fitness goal"):
        r = at(text)
        assert r.intent == "navigate" and r.navigate.screen == "goal" and r.navigate.query == "fitness", text
    assert at("open my fitness goal").reply == 'Opening your goal "fitness".'


def test_details_beat_navigation_words():
    r = at("remind me to change password tomorrow 9am")
    assert r.intent == "reminder" and r.navigate is None
    assert r.reminder.title == "Change password"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T09:00:00+05:30"
    assert at("remind me to check the news at 7 pm").intent == "reminder"
    assert at("set alarm at 6 am to wake up").reminder.title == "Wake up"
    g = at("new goal read daily for 21 days")
    assert g.intent == "goal" and g.goal.days == 21


def test_time_without_title_is_a_reminder_draft():
    r = at("remind me tomorrow")
    assert r.intent == "reminder" and r.reminder.title == "Reminder"
    assert r.reminder.remind_at.isoformat() == "2026-12-11T09:00:00+05:30"
    assert r.reply == "Okay! I'll remind you tomorrow at 9 AM."
    te = at("remind me tomorrow", "te")
    assert te.reminder.title == "రిమైండర్" and te.reply == "సరే! రేపు ఉదయం 9 గంటలకు గుర్తు చేస్తాను."


def test_navigate_replies_in_both_languages():
    assert at("open settings").reply == "Opening your settings."
    assert at("open settings", "te").reply == "సెట్టింగ్స్ తెరుస్తున్నాను."
    assert "confirm" in at("delete my account").reply
    assert any("ఀ" <= ch <= "౿" for ch in at("delete my account", "te").reply)


def test_unknown_stays_unknown():
    for text in ("what's the weather like", "tell me a joke", "blah blah"):
        r = at(text)
        assert r.intent == "unknown" and r.navigate is None and r.reminder is None and r.goal is None


def test_endpoint_navigate_shape(client, auth):
    res = client.post(API, json={"text": "open my fitness goal", "now": NOW_ISO}, headers=auth)
    body = res.json()
    assert res.status_code == 200
    assert body["intent"] == "navigate" and body["reminder"] is None and body["goal"] is None
    assert body["navigate"] == {"screen": "goal", "query": "fitness"}
    res = client.post(API, json={"text": "remind me to call Amma at 7 pm", "now": NOW_ISO}, headers=auth)
    assert res.json()["navigate"] is None


def test_gemini_navigate(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "navigate", "screen": "news", "query": "ignored"}))
    r = service.parse("ee roju varthalu chupinchu", NOW, "te")
    assert r.source == "ai" and r.intent == "navigate"
    assert r.navigate.screen == "news" and r.navigate.query is None
    assert r.reply == "ఈ రోజు వార్తలు తెరుస్తున్నాను."
    schema = json.loads(gemini.requests[0].content)["generationConfig"]["responseSchema"]["properties"]
    assert "navigate" in schema["intent"]["enum"] and "delete_account" in schema["screen"]["enum"]


def test_gemini_navigate_to_one_goal(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "navigate", "screen": "goal", "query": " fitness "}))
    r = service.parse("open my fitness goal", NOW, "en")
    assert r.source == "ai" and r.navigate.screen == "goal" and r.navigate.query == "fitness"
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "navigate", "screen": "goal", "query": ""}))
    assert service.parse("open my goal", NOW, "en").navigate.screen == "goals"


def test_gemini_invalid_screen_falls_back_to_rules(gemini):
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "navigate", "screen": "admin_panel"}))
    r = service.parse("open settings", NOW, "en")
    assert r.source == "rules" and r.navigate.screen == "settings"
    gemini.response = httpx.Response(200, json=gemini_reply({"intent": "navigate"}))
    assert service.parse("open settings", NOW, "en").source == "rules"


def test_gemini_draft_for_risky_ask_is_rejected(gemini):
    gemini.response = httpx.Response(
        200, json=gemini_reply({"intent": "reminder", "title": "Delete account", "remind_at": "2026-12-10T19:00:00+05:30"})
    )
    r = service.parse("delete my account", NOW, "en")
    assert r.source == "rules" and r.intent == "navigate" and r.navigate.screen == "delete_account"
    # ...but a reminder said as one is fine.
    gemini.response = httpx.Response(
        200, json=gemini_reply({"intent": "reminder", "title": "Change password", "remind_at": "2026-12-11T09:00:00+05:30"})
    )
    r = service.parse("remind me to change password tomorrow 9am", NOW, "en")
    assert r.source == "ai" and r.intent == "reminder"
