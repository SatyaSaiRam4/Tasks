"""A deliberately small Markdown renderer for the public policy pages.

The policy texts live as Markdown files in ./policies (one source for the web
pages and for the Play Store documents). Only what those files use is
supported: # headings, paragraphs, "- " and "1. " lists, simple | tables |, **bold**,
`code` and [links](url). All text is HTML-escaped first; links may only point
to https://, mailto:, a path on this site or a #section.
"""

import re
from html import escape

_LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
_BOLD = re.compile(r"\*\*(.+?)\*\*")
_CODE = re.compile(r"`([^`]+)`")
_SAFE_URL = re.compile(r"^(https://|mailto:|/|#)")
_NUMBERED = re.compile(r"^\d+\.\s+")


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def inline(text: str) -> str:
    """One line of Markdown → HTML. `text` is raw (unescaped) Markdown."""
    out = escape(text, quote=True)

    def link(m: re.Match) -> str:
        label, url = m.group(1), m.group(2)
        # The URL was escaped with the rest of the line; & stays &amp; in href, which is correct HTML.
        if not _SAFE_URL.match(url.replace("&amp;", "&")):
            return label
        return f'<a href="{url}">{label}</a>'

    out = _CODE.sub(r"<code>\1</code>", out)
    out = _LINK.sub(link, out)
    return _BOLD.sub(r"<strong>\1</strong>", out)


def render(markdown: str) -> str:
    """Block-level Markdown → HTML."""
    html: list[str] = []
    para: list[str] = []
    items: list[str] = []
    ordered = False
    rows: list[list[str]] = []

    def flush() -> None:
        nonlocal ordered
        if para:
            html.append(f"<p>{inline(' '.join(para))}</p>")
            para.clear()
        if items:
            tag = "ol" if ordered else "ul"
            html.append(f"<{tag}>" + "".join(f"<li>{inline(i)}</li>" for i in items) + f"</{tag}>")
            items.clear()
            ordered = False
        if rows:
            head, *body = rows
            cells = lambda row, tag: "".join(f"<{tag}>{inline(c)}</{tag}>" for c in row)
            html.append(
                '<div class="table"><table><thead><tr>' + cells(head, "th") + "</tr></thead><tbody>"
                + "".join(f"<tr>{cells(r, 'td')}</tr>" for r in body) + "</tbody></table></div>"
            )
            rows.clear()

    for raw in markdown.splitlines():
        line = raw.strip()
        if not line:
            flush()
        elif line.startswith("#"):
            flush()
            level = min(len(line) - len(line.lstrip("#")), 3)
            text = line[level:].strip()
            html.append(f'<h{level} id="{_slug(text)}">{inline(text)}</h{level}>')
        elif line.startswith("- ") or _NUMBERED.match(line):
            numbered = not line.startswith("- ")
            if para or rows or (items and numbered != ordered):
                flush()
            ordered = numbered
            items.append(_NUMBERED.sub("", line, count=1) if numbered else line[2:])
        elif line.startswith("|"):
            if para or items:
                flush()
            cells = [c.strip() for c in line.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                continue  # the header separator row
            rows.append(cells)
        elif items and raw.startswith("  "):
            items[-1] += " " + line  # a list item continued on the next line
        else:
            if items or rows:
                flush()
            para.append(line)
    flush()
    return "\n".join(html)
