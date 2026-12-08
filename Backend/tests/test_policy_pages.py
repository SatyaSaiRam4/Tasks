"""The public policy pages (Google Play needs them reachable without signing in)."""

import re

import pytest

from app.modules.pages.markdown import render
from app.modules.pages.router import PAGES

PATHS = list(PAGES)


@pytest.mark.parametrize("path", PATHS)
def test_every_policy_page_is_public_and_complete(client, path):
    res = client.get(path)
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/html")
    page = res.text
    assert 'name="viewport"' in page  # readable on phones
    # Nothing left unrendered or unfilled.
    for leftover in ("{{", "}}", "**", "]("):
        assert leftover not in page, (path, leftover)
    # Every page links every other page.
    for other in PATHS:
        assert f'href="{other}"' in page
    assert 'aria-current="page"' in page


def test_links_between_pages_all_resolve(client):
    for path in PATHS:
        for href in re.findall(r'href="(/[^"#]*)', client.get(path).text):
            assert client.get(href).status_code == 200, (path, href)


def test_policies_name_the_developer_and_escape_it(client, monkeypatch):
    from app.core import config

    monkeypatch.setattr(config, "DEVELOPER_NAME", "")
    assert "Memo's developer" in client.get("/privacy").text
    monkeypatch.setattr(config, "DEVELOPER_NAME", "A <b>Dev</b>")
    for path in ("/privacy", "/terms"):
        page = client.get(path).text
        assert "A &lt;b&gt;Dev&lt;/b&gt;" in page and "<b>Dev</b>" not in page


def test_policies_state_what_the_app_really_does(client):
    privacy = client.get("/privacy").text
    for fact in ("not end-to-end encryption", "Open-Meteo", "MSG91", "Public profile", "/data-retention", "/whatsapp-consent"):
        assert fact in privacy, fact
    retention = client.get("/data-retention").text
    for fact in ("The day after the plan", "7 days after the reminder", "30 days", "YES or STOP"):
        assert fact in retention, fact
    community = client.get("/community-guidelines").text
    assert "Report a profile" in community and "Block someone" in community  # the in-app report and block
    terms = client.get("/terms").text
    assert "not an emergency alert system" in terms


def test_the_deletion_page_keeps_its_form_and_explains_what_goes(client):
    page = client.get("/account/delete").text
    assert "/api/v1/auth/delete-account" in page and 'id="step1"' in page and 'id="step2"' in page
    assert "Deleting is permanent" in page and "6-digit code" in page


def test_markdown_is_escaped_and_links_are_limited():
    html = render("Hi <script>alert(1)</script> [x](javascript:alert(1)) [ok](/privacy) [web](https://example.com)")
    assert "<script>" not in html and "&lt;script&gt;" in html
    assert 'href="javascript' not in html
    assert '<a href="/privacy">ok</a>' in html and '<a href="https://example.com">web</a>' in html


def test_markdown_blocks():
    html = render("# Title\n\nText **bold**.\n\n- a\n- b\n\n1. one\n2. two\n\n| A | B |\n|---|---|\n| 1 | 2 |")
    assert '<h1 id="title">Title</h1>' in html
    assert "<p>Text <strong>bold</strong>.</p>" in html
    assert "<ul><li>a</li><li>b</li></ul>" in html
    assert "<ol><li>one</li><li>two</li></ol>" in html
    assert "<th>A</th>" in html and "<td>2</td>" in html


def test_memo_is_for_adults_only(client):
    terms = client.get("/terms").text
    privacy = client.get("/privacy").text
    assert "at least 18 years old" in terms and "13 years" not in terms
    assert "adults aged 18 and over" in privacy and "under 13" not in privacy
