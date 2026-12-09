"""Daily news: publisher RSS is parsed defensively and served to signed-in people.

No test touches the network: fetching is replaced with canned feeds.
"""

from datetime import UTC, datetime

import pytest

from app.modules.news import service
from app.modules.news.service import FEEDS, Headline, parse_feed

API = "/api/v1"

HINDU = next(f for f in FEEDS if f.key == "hindu-india")

RSS = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>The Hindu</title>
<item>
  <title><![CDATA[Rains lash <b>Hyderabad</b> &amp; nearby districts]]></title>
  <description><![CDATA[<p>Heavy <b>rain</b> closed schools in three districts on Wednesday.</p>]]></description>
  <media:thumbnail url="http://ichef.bbci.co.uk/ace/ws/240/pic.jpg" width="240"/>
  <link>https://www.thehindu.com/news/rains/article1.ece</link>
  <pubDate>Wed, 09 Dec 2026 10:30:00 +0530</pubDate>
</item>
<item>
  <title>Older story</title>
  <link>http://www.thehindu.com/news/older/article2.ece</link>
  <pubDate>Tue, 08 Dec 2026 08:00:00 +0530</pubDate>
</item>
<item><title>Off-site link</title><link>https://evil.example.com/thehindu.com</link></item>
<item><title>Script link</title><link>javascript:alert(1)</link></item>
<item><title></title><link>https://www.thehindu.com/empty</link></item>
</channel></rss>"""


@pytest.fixture(autouse=True)
def _fresh_cache(monkeypatch):
    # "Now" is just after the canned stories, so none of them counts as old.
    monkeypatch.setattr(service, "_now", lambda: datetime(2026, 12, 9, 12, 0, tzinfo=UTC))
    service.clear_cache()
    yield
    service.clear_cache()


def test_parse_keeps_headline_source_time_and_safe_links_only():
    items = parse_feed(RSS, HINDU)
    assert [h.title for h in items] == ["Rains lash Hyderabad & nearby districts", "Older story"]
    assert items[0].url == "https://www.thehindu.com/news/rains/article1.ece"
    assert items[1].url.startswith("https://")  # http upgraded
    assert items[0].source == "The Hindu" and items[0].lang == "en"
    assert items[0].published_at is not None and items[0].published_at.isoformat() == "2026-12-09T05:00:00+00:00"
    # The publisher's own summary (tags stripped) and picture (https, sharper BBC size).
    assert items[0].summary == "Heavy rain closed schools in three districts on Wednesday."
    assert items[0].image == "https://ichef.bbci.co.uk/ace/ws/480/pic.jpg"
    assert items[1].summary is None and items[1].image is None


def test_summary_is_cut_short_and_pictures_come_from_img_tags():
    long_text = "word " * 200
    body = f"""<rss><channel><item><title>T</title><link>https://www.thehindu.com/a</link>
      <description>{long_text}</description>
      <encoded>&lt;img src="https://th-i.thgim.com/pic.jpg"&gt;</encoded>
      </item><item><title>U</title><link>https://www.thehindu.com/b</link>
      <description>&lt;img src="javascript:alert(1)"&gt;</description></item></channel></rss>""".encode()
    first, second = parse_feed(body, HINDU)
    assert first.summary is not None and len(first.summary) <= service.SUMMARY_MAX + 1 and first.summary.endswith("…")
    assert first.image == "https://th-i.thgim.com/pic.jpg"
    assert second.image is None


def test_parse_refuses_entities_and_garbage():
    bomb = b'<?xml version="1.0"?><!DOCTYPE r [<!ENTITY a "aaaa">]><rss><channel><item><title>&a;</title><link>https://www.thehindu.com/x</link></item></channel></rss>'
    assert parse_feed(bomb, HINDU) == []
    assert parse_feed(b"not xml at all", HINDU) == []
    assert parse_feed(b"x" * (service.MAX_FEED_BYTES + 1), HINDU) == []


def test_news_needs_sign_in(client):
    assert client.get(f"{API}/news").status_code == 401


def test_news_by_language_newest_first_and_cached(client, auth, monkeypatch):
    calls = []

    def fake_fetch(feed):
        calls.append(feed.key)
        if feed.key == "sakshi-ap":
            return [Headline("తెలుగు వార్త", "https://www.sakshi.com/news/1", "Sakshi", "te", None)]
        if feed.key == "hindu-india":
            return parse_feed(RSS, HINDU)
        if feed.key == "hindu-ap":
            # The same story in another section is shown once.
            return parse_feed(RSS, HINDU)[:1]
        return None  # the rest are down

    monkeypatch.setattr(service, "_fetch", fake_fetch)

    te = client.get(f"{API}/news", params={"lang": "te"}, headers=auth).json()
    assert [h["title"] for h in te["items"]] == ["తెలుగు వార్త"]
    assert te["items"][0]["source"] == "Sakshi"

    en = client.get(f"{API}/news", params={"lang": "en"}, headers=auth).json()
    assert [h["title"] for h in en["items"]] == ["Rains lash Hyderabad & nearby districts", "Older story"]
    assert en["updated_at"] is not None

    both = client.get(f"{API}/news", headers=auth).json()
    assert {h["lang"] for h in both["items"]} == {"te", "en"}

    # Every feed was fetched once; asking again within 30 minutes uses the cache.
    assert sorted(calls) == sorted(f.key for f in FEEDS)
    client.get(f"{API}/news", headers=auth)
    assert len(calls) == len(FEEDS)

    assert client.get(f"{API}/news", params={"lang": "fr"}, headers=auth).status_code == 422


def test_a_feed_that_goes_down_keeps_its_last_headlines(client, auth, monkeypatch):
    monkeypatch.setattr(service, "_fetch", lambda feed: parse_feed(RSS, HINDU) if feed.key == "hindu-india" else None)
    first = client.get(f"{API}/news", params={"lang": "en"}, headers=auth).json()
    assert len(first["items"]) == 2

    # 31 minutes later the feed fails: the old headlines stay.
    monkeypatch.setattr(service.time, "time", lambda: 10**10)
    monkeypatch.setattr(service, "_fetch", lambda feed: None)
    again = client.get(f"{API}/news", params={"lang": "en"}, headers=auth).json()
    assert [h["title"] for h in again["items"]] == [h["title"] for h in first["items"]]


def test_sources_take_turns_and_old_news_is_dropped(client, auth, monkeypatch):
    def story(source, n, day):
        return Headline(f"{source} {n}", f"https://www.thehindu.com/{source}/{n}", source, "en", datetime(2026, 12, day, 9, n, tzinfo=UTC))

    def fake_fetch(feed):
        if feed.key == "hindu-india":
            return [story("hindu", n, 9) for n in range(5)]
        if feed.key == "bbc-india":
            return [Headline("BBC 1", "https://www.bbc.com/news/1", "BBC News", "en", datetime(2026, 12, 9, 8, 0, tzinfo=UTC))]
        if feed.key == "hindu-ap":
            return [story("stale", 1, 1)]  # a week old
        return None

    monkeypatch.setattr(service, "_fetch", fake_fetch)
    titles = [h["title"] for h in client.get(f"{API}/news", params={"lang": "en"}, headers=auth).json()["items"]]
    assert titles[:2] == ["hindu 4", "BBC 1"]  # the BBC story isn't buried under The Hindu's five
    assert "stale 1" not in titles


def test_hindu_pictures_use_the_lighter_size():
    big = "https://th-i.thgim.com/public/x/article1.ece/alternates/LANDSCAPE_1200/navy.jpg"
    assert service._safe_image(big) == big.replace("LANDSCAPE_1200", "LANDSCAPE_615")
    other = "https://example.com/alternates/LANDSCAPE_1200/a.jpg"
    assert service._safe_image(other) == other
