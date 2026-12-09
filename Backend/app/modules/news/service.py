"""Daily news: headlines from publishers' public RSS feeds, in Telugu and English.

Only the headline, the publisher's name, the time and the link are kept. The
app shows those and opens the story on the publisher's own site, which is how
RSS feeds are meant to be used. Nothing is stored in the database: each server
keeps the latest headlines in memory and fetches them again every 30 minutes,
and only when someone asks. No API key, no cost.

Feeds are outside our control, so they are treated as untrusted:
  - responses over MAX_FEED_BYTES are dropped;
  - documents that declare a DTD or entities are refused (the standard
    library parser never loads external entities, and this also rules out
    entity-expansion tricks);
  - tags are stripped from titles, and links must be https on the
    publisher's own domain, so a feed can't send people elsewhere.
"""

from __future__ import annotations

import html
import logging
import re
import threading
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime
from itertools import zip_longest
from urllib.parse import urlsplit

import httpx

log = logging.getLogger(__name__)

CACHE_SECONDS = 30 * 60
# After a failed fetch, wait this long before trying that feed again.
RETRY_SECONDS = 5 * 60
FETCH_TIMEOUT = 8.0
MAX_FEED_BYTES = 3 * 1024 * 1024
PER_FEED = 25
MAX_ITEMS = 60
TITLE_MAX = 300
SUMMARY_MAX = 280
MAX_AGE = timedelta(days=3)
USER_AGENT = "MemoNews/1.0 (+headlines with links to the publisher)"


@dataclass(frozen=True)
class Feed:
    key: str
    source: str  # shown to people as the publisher's name
    lang: str  # "te" or "en"
    url: str
    domain: str  # story links must be on this domain (or a subdomain)


FEEDS: tuple[Feed, ...] = (
    Feed("bbc-telugu", "BBC Telugu", "te", "https://feeds.bbci.co.uk/telugu/rss.xml", "bbc.com"),
    # Sakshi's statewide feeds (its main rss.xml is one district; "top-news" stopped in 2022).
    Feed("sakshi-ap", "Sakshi", "te", "https://www.sakshi.com/rss/andhra-pradesh.xml", "sakshi.com"),
    Feed("sakshi-telangana", "Sakshi", "te", "https://www.sakshi.com/rss/telangana.xml", "sakshi.com"),
    Feed("ntv-telugu", "NTV Telugu", "te", "https://ntvtelugu.com/feed", "ntvtelugu.com"),
    Feed("hindu-india", "The Hindu", "en", "https://www.thehindu.com/news/national/feeder/default.rss", "thehindu.com"),
    Feed(
        "hindu-ap",
        "The Hindu",
        "en",
        "https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss",
        "thehindu.com",
    ),
    Feed(
        "hindu-hyderabad",
        "The Hindu",
        "en",
        "https://www.thehindu.com/news/cities/Hyderabad/feeder/default.rss",
        "thehindu.com",
    ),
    Feed("bbc-india", "BBC News", "en", "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml", "bbc.co.uk"),
)

LANGS = ("te", "en")


@dataclass(frozen=True)
class Headline:
    title: str
    url: str
    source: str
    lang: str
    published_at: datetime | None
    # The publisher's own short summary and picture from the feed, when it has them.
    summary: str | None = None
    image: str | None = None


@dataclass
class _Entry:
    items: list[Headline]
    fetched_at: float  # when items were last fetched successfully (0 = never)
    tried_at: float  # when a fetch was last attempted


_cache: dict[str, _Entry] = {}
_lock = threading.Lock()
_refreshing: set[str] = set()

_TAG = re.compile(r"<[^>]+>")
_SPACE = re.compile(r"\s+")
_DTD = re.compile(rb"<!(DOCTYPE|ENTITY)", re.IGNORECASE)
_IMG = re.compile(r"""<img[^>]+src=["']([^"']+)["']""", re.IGNORECASE)


def _clean_title(raw: str | None) -> str:
    if not raw:
        return ""
    text = _SPACE.sub(" ", html.unescape(_TAG.sub(" ", raw))).strip()
    return text[:TITLE_MAX]


def _safe_link(raw: str | None, domain: str) -> str | None:
    if not raw:
        return None
    link = raw.strip()
    try:
        parts = urlsplit(link)
    except ValueError:
        return None
    host = (parts.hostname or "").lower()
    if parts.scheme == "http":
        # Some feeds still list http links for https sites; the app opens only https.
        link = "https" + link[4:]
    elif parts.scheme != "https":
        return None
    # BBC's English stories live on bbc.com as well as bbc.co.uk.
    domains = (domain, "bbc.com") if domain == "bbc.co.uk" else (domain,)
    if not any(host == d or host.endswith("." + d) for d in domains):
        return None
    return link


def _summary(raw: str | None, title: str) -> str | None:
    """The feed's description as plain text, cut to a few lines; None if it adds nothing."""
    text = _SPACE.sub(" ", html.unescape(_TAG.sub(" ", raw or ""))).strip()
    if not text or text == title:
        return None
    if len(text) > SUMMARY_MAX:
        text = text[:SUMMARY_MAX].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return text


def _safe_image(raw: str | None) -> str | None:
    """A picture URL the app may load: https only (http is upgraded), nothing odd."""
    if not raw:
        return None
    url = html.unescape(raw.strip())
    if url.startswith("http://"):
        url = "https://" + url[7:]
    if not url.startswith("https://") or len(url) > 1000 or any(c.isspace() for c in url):
        return None
    # BBC's feeds point at 240 px pictures; its image server has sharper ones at 480.
    if url.startswith("https://ichef.bbci.co.uk/"):
        url = url.replace("/240/", "/480/", 1)
    # The Hindu's feeds point at 1200 px pictures (about 140 KB); its 615 px
    # ones are about a third of that and still sharp on a phone.
    elif url.startswith("https://th-i.thgim.com/"):
        url = url.replace("/alternates/LANDSCAPE_1200/", "/alternates/LANDSCAPE_615/", 1)
    return url


def _image(node: ET.Element) -> str | None:
    """The story's picture: media:thumbnail / media:content / an image enclosure, else the first <img>."""
    for child in node:
        name = _local(child.tag)
        url = child.get("url")
        kind = (child.get("type") or "").lower()
        if (
            name == "thumbnail"
            or (name == "content" and (child.get("medium") == "image" or kind.startswith("image/")))
            or (name == "enclosure" and kind.startswith("image/"))
        ) and (image := _safe_image(url)):
            return image
    for child in node:
        if _local(child.tag) in ("encoded", "description") and child.text:
            match = _IMG.search(child.text)
            if match and (image := _safe_image(match.group(1))):
                return image
    return None


def _parse_time(raw: str | None) -> datetime | None:
    if not raw:
        return None
    raw = raw.strip()
    try:
        dt = parsedate_to_datetime(raw)
    except (TypeError, ValueError, IndexError):
        try:
            dt = datetime.fromisoformat(raw)
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _child_text(node: ET.Element, *names: str) -> str | None:
    for child in node:
        if _local(child.tag) in names:
            if _local(child.tag) == "link" and child.get("href"):
                return child.get("href")  # Atom
            return child.text
    return None


def parse_feed(body: bytes, feed: Feed) -> list[Headline]:
    """Headlines from one RSS (or Atom) document. Bad or unsafe documents give []."""
    if len(body) > MAX_FEED_BYTES or _DTD.search(body[:4096]):
        return []
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        return []
    out: list[Headline] = []
    for node in root.iter():
        if _local(node.tag) not in ("item", "entry"):
            continue
        title = _clean_title(_child_text(node, "title"))
        url = _safe_link(_child_text(node, "link", "guid"), feed.domain)
        if not title or not url:
            continue
        published = _parse_time(_child_text(node, "pubDate", "published", "updated", "date"))
        out.append(
            Headline(
                title=title,
                url=url,
                source=feed.source,
                lang=feed.lang,
                published_at=published,
                summary=_summary(_child_text(node, "description", "summary"), title),
                image=_image(node),
            )
        )
        if len(out) >= PER_FEED:
            break
    return out


def _fetch(feed: Feed) -> list[Headline] | None:
    """The feed's headlines, or None if it couldn't be fetched."""
    try:
        headers = {"User-Agent": USER_AGENT}
        with (
            httpx.Client(timeout=FETCH_TIMEOUT, follow_redirects=True, headers=headers) as client,
            client.stream("GET", feed.url) as response,
        ):
            if response.status_code != 200:
                log.info("News feed %s answered %s", feed.key, response.status_code)
                return None
            chunks: list[bytes] = []
            size = 0
            for chunk in response.iter_bytes():
                size += len(chunk)
                if size > MAX_FEED_BYTES:
                    log.info("News feed %s is too large", feed.key)
                    return None
                chunks.append(chunk)
        return parse_feed(b"".join(chunks), feed)
    except httpx.HTTPError as exc:
        log.info("News feed %s failed: %s", feed.key, exc.__class__.__name__)
        return None


def _due(feed: Feed, now: float) -> bool:
    entry = _cache.get(feed.key)
    if entry is None:
        return True
    if now - entry.fetched_at < CACHE_SECONDS:
        return False
    return now - entry.tried_at >= RETRY_SECONDS


def _refresh(feeds: list[Feed]) -> None:
    """Fetch the given feeds in parallel. Only one request refreshes a feed at a time."""
    with _lock:
        now = time.time()
        todo = [f for f in feeds if f.key not in _refreshing and _due(f, now)]
        _refreshing.update(f.key for f in todo)
    if not todo:
        return
    try:
        with ThreadPoolExecutor(max_workers=len(todo)) as pool:
            results = list(pool.map(_fetch, todo))
        with _lock:
            now = time.time()
            for feed, items in zip(todo, results, strict=True):
                old = _cache.get(feed.key)
                if items is None:
                    # Keep yesterday's headlines rather than none at all.
                    _cache[feed.key] = _Entry(old.items if old else [], old.fetched_at if old else 0, now)
                else:
                    _cache[feed.key] = _Entry(items, now, now)
    finally:
        with _lock:
            _refreshing.difference_update(f.key for f in todo)


def _now() -> datetime:
    return datetime.now(UTC)


def headlines(lang: str) -> tuple[list[Headline], datetime | None]:
    """Fresh headlines for "te", "en" or "all", and when they were last fetched.

    Sources take turns (newest first within each), so one busy publisher
    can't push the others off the list; with "all" the languages alternate too.
    """
    langs = LANGS if lang == "all" else (lang,)
    feeds = [f for f in FEEDS if f.lang in langs]
    _refresh(feeds)

    with _lock:
        entries = {f.key: _cache.get(f.key) for f in feeds}
    cutoff = _now() - MAX_AGE
    oldest = datetime.min.replace(tzinfo=UTC)
    queues: dict[str, list[Headline]] = {}
    for feed in feeds:
        entry = entries[feed.key]
        # A feed that stopped updating shouldn't show old news as today's.
        fresh = [h for h in (entry.items if entry else []) if h.published_at is None or h.published_at >= cutoff]
        queues[feed.key] = sorted(fresh, key=lambda h: h.published_at or oldest, reverse=True)

    # Turn order: with "all", Telugu and English feeds alternate.
    by_lang = [[f.key for f in feeds if f.lang == code] for code in langs]
    order = [key for group in zip_longest(*by_lang) for key in group if key]

    items: list[Headline] = []
    seen: set[str] = set()
    while len(items) < MAX_ITEMS and any(queues.values()):
        for key in order:
            if not queues[key]:
                continue
            item = queues[key].pop(0)
            # The Hindu lists a story in several sections; show it once.
            link = item.url.split("?")[0].rstrip("/")
            if link in seen:
                continue
            seen.add(link)
            items.append(item)

    fetched = [e.fetched_at for e in entries.values() if e and e.fetched_at]
    updated = datetime.fromtimestamp(max(fetched), UTC) if fetched else None
    return items[:MAX_ITEMS], updated


def clear_cache() -> None:
    """For tests."""
    with _lock:
        _cache.clear()
        _refreshing.clear()
