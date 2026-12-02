from datetime import UTC, datetime

from app.integrations.messages import whatsapp_variables

AT = datetime(2026, 10, 10, 13, 0, tzinfo=UTC)  # 6:30 PM in India


def test_single_template_is_one_line():
    (line,) = whatsapp_variables("single", "Satya Sai", "Call the electrician", "Bring\nthe card", AT, "Asia/Kolkata")
    assert line == "⏰ Call the electrician · Sat, 10 Oct at 6:30 PM · 📝 Bring the card"
    assert "\n" not in line  # WhatsApp rejects line breaks in template variables


def test_detailed_template_fills_three_variables():
    assert whatsapp_variables("detailed", "Satya Sai", "Pay the bill", "Online", AT, "Asia/Kolkata") == [
        "Satya",
        "Pay the bill",
        "Sat, 10 Oct at 6:30 PM",
    ]


def test_task_time_template_fills_two_variables():
    from app.integrations.messages import consent_variables

    assert whatsapp_variables("task_time", "Satya Sai", "Pay the bill", "Online", AT, "Asia/Kolkata") == [
        "Pay the bill · 📝 Online",
        whatsapp_variables("detailed", "x", "y", None, AT, "Asia/Kolkata")[2],
    ]
    assert len(whatsapp_variables("task_time", "A", "Call", None, AT, None)) == 2
    asks = consent_variables("task_time", "Satya Sai")
    assert len(asks) == 2 and "YES" in asks[0] and "*" not in asks[0]


def test_the_scheduled_task_template_always_gets_exactly_two_values():
    """memo_scheduled_task_update has {{1}} task and {{2}} date and time: whatever
    MSG91_WHATSAPP_TEMPLATE_STYLE is set to, exactly 2 values go, in that order."""
    from app.core.config import template_style
    from app.integrations.messages import consent_variables

    for configured in ("single", "detailed", "", "task_time", "DETAILED "):
        style = template_style("memo_scheduled_task_update", configured)
        assert style == "task_time"
        values = whatsapp_variables(style, "Satya Sai", "Pay the bill", None, AT, "Asia/Kolkata")
        assert len(values) == 2 and values[0] == "Pay the bill" and " at " in values[1]
        assert len(consent_variables(style, "Satya")) == 2
    # Other templates still follow the setting.
    assert template_style("memo", "single") == "single"
    assert template_style("some_other", " Detailed ") == "detailed"
