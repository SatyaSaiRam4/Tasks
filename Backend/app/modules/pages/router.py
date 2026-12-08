"""Public web pages app stores ask for (Google Play, APKPure): the privacy
policy, terms, data retention, community guidelines, WhatsApp consent, support,
open-source licenses, and a page where anyone can delete their Memo account
without the app (/account/delete). Plain HTML, no sign-in, served by this
backend so they're up whenever the API is.

The texts live in ./policies as Markdown, the one source for these pages and
the Play Store documents (play-store/03-legal-and-policies). {{contact}} becomes
SUPPORT_EMAIL and {{developer}} becomes DEVELOPER_NAME."""

from functools import cache
from html import escape
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

from app.core import config

from .markdown import render

router = APIRouter(include_in_schema=False)

POLICY_DIR = Path(__file__).parent / "policies"

# path -> (Markdown file, page title, menu label)
PAGES = {
    "/privacy": ("privacy.md", "Memo – Privacy Policy", "Privacy"),
    "/terms": ("terms.md", "Memo – Terms of Use", "Terms"),
    "/data-retention": ("data-retention.md", "Memo – Data Retention", "Data retention"),
    "/community-guidelines": ("community-guidelines.md", "Memo – Community Guidelines", "Community guidelines"),
    "/whatsapp-consent": ("whatsapp-consent.md", "Memo – WhatsApp Consent", "WhatsApp consent"),
    "/account/delete": ("account-deletion.md", "Memo – Delete your account", "Delete account"),
    "/support": ("support.md", "Memo – Support", "Support"),
    "/licenses": ("licenses.md", "Memo – Open-source licenses", "Licenses"),
}

STYLE = """
<style>
  :root { color-scheme: light dark; }
  body { font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; margin: 0; background: #f6f3ec; color: #1b2133; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 30px; margin: 0 0 4px; } h2 { font-size: 20px; margin: 28px 0 8px; }
  .muted { color: #6b6f7d; font-size: 14px; }
  h3 { font-size: 17px; margin: 20px 0 6px; }
  li { margin: 4px 0; } a { color: #8a6a1f; }
  code { font-size: 14px; background: rgba(127,127,127,.15); padding: 1px 5px; border-radius: 5px; }
  .table { overflow-x: auto; margin: 12px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 15px; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid #e3dccb; }
  th { font-weight: 700; }
  nav { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e3dccb; font-size: 14px; }
  nav a { display: inline-block; margin: 4px 14px 4px 0; }
  a:focus-visible, button:focus-visible, input:focus-visible { outline: 3px solid #d4af6a; outline-offset: 2px; }
  form { background: #fff; border: 1px solid #e3dccb; border-radius: 14px; padding: 20px; margin: 20px 0; }
  label { display: block; font-weight: 600; margin: 12px 0 6px; }
  input { width: 100%; box-sizing: border-box; font-size: 16px; padding: 12px; border: 1px solid #cfc6b1; border-radius: 10px; }
  button { margin-top: 16px; font-size: 16px; font-weight: 600; padding: 12px 18px; border: 0; border-radius: 10px; background: #1b2133; color: #f3dca6; cursor: pointer; }
  button.danger { background: #b3261e; color: #fff; } button:disabled { opacity: .5; }
  .msg { margin-top: 12px; font-weight: 600; } .ok { color: #1e7a3c; } .err { color: #b3261e; }
  @media (prefers-color-scheme: dark) {
    body { background: #0b1122; color: #efe9dc; } form { background: #141b30; border-color: #2a3350; }
    input { background: #0b1122; color: #efe9dc; border-color: #2a3350; } a { color: #d4af6a; } .muted { color: #9aa1b4; }
    button { background: #d4af6a; color: #0b1122; }
    th, td, nav { border-color: #2a3350; }
  }
</style>
"""


def _contact() -> str:
    if config.SUPPORT_EMAIL:
        email = escape(config.SUPPORT_EMAIL)
        return f'<a href="mailto:{email}">{email}</a>'
    return "the developer contact address on the page where you downloaded Memo"


def _developer() -> str:
    return escape(config.DEVELOPER_NAME) if config.DEVELOPER_NAME else "Memo's developer"


@cache
def _policy_html(file: str) -> str:
    return render((POLICY_DIR / file).read_text(encoding="utf-8"))


def policy(path: str) -> str:
    """The page's text as HTML, with the contact and developer filled in."""
    return _policy_html(PAGES[path][0]).replace("{{contact}}", _contact()).replace("{{developer}}", _developer())


def _menu(current: str) -> str:
    here = ' aria-current="page"'
    links = " ".join(
        f'<a href="{path}"{here if path == current else ""}>{escape(label)}</a>' for path, (_, _, label) in PAGES.items()
    )
    return f'<nav aria-label="Memo policies">{links}</nav>'


def _page(path: str, body: str) -> HTMLResponse:
    return HTMLResponse(
        f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>{escape(PAGES[path][1])}</title>{STYLE}</head>
<body><main>{body}{_menu(path)}</main></body></html>"""
    )


def _policy_route(path: str):
    def show() -> HTMLResponse:
        return _page(path, policy(path))

    return show


for _path in PAGES:
    if _path != "/account/delete":  # has its own route below, with the deletion form
        router.add_api_route(_path, _policy_route(_path), methods=["GET"], response_class=HTMLResponse)


@router.get("/account/delete", response_class=HTMLResponse)
def delete_account_page() -> HTMLResponse:
    return _page(
        "/account/delete",
        f"""
{policy("/account/delete")}

<form id="step1">
  <label for="email">Your account's email</label>
  <input id="email" type="email" autocomplete="email" required>
  <button type="submit">Email me a code</button>
  <div class="msg" id="msg1"></div>
</form>

<form id="step2" hidden>
  <label for="code">6-digit code from the email</label>
  <input id="code" inputmode="numeric" pattern="[0-9]{{6}}" maxlength="6" required>
  <button type="submit" class="danger">Delete my account permanently</button>
  <div class="msg" id="msg2"></div>
</form>


<script>
  const api = "/api/v1/auth/delete-account";
  const show = (el, text, ok) => {{ el.textContent = text; el.className = "msg " + (ok ? "ok" : "err"); }};
  const error = async res => {{ try {{ return (await res.json()).error.message; }} catch {{ return "Something went wrong. Please try again."; }} }};
  document.getElementById("step1").addEventListener("submit", async e => {{
    e.preventDefault();
    const button = e.target.querySelector("button"), msg = document.getElementById("msg1");
    button.disabled = true;
    try {{
      const res = await fetch(api + "/request", {{ method: "POST", headers: {{ "content-type": "application/json" }},
        body: JSON.stringify({{ email: document.getElementById("email").value.trim() }}) }});
      if (!res.ok) throw new Error(await error(res));
      show(msg, "If that email has a Memo account, a code is on its way. Check your inbox (and spam).", true);
      document.getElementById("step2").hidden = false;
    }} catch (err) {{ show(msg, err.message, false); }}
    button.disabled = false;
  }});
  document.getElementById("step2").addEventListener("submit", async e => {{
    e.preventDefault();
    if (!confirm("Delete your Memo account and all its data? This can't be undone.")) return;
    const button = e.target.querySelector("button"), msg = document.getElementById("msg2");
    button.disabled = true;
    try {{
      const res = await fetch(api + "/confirm", {{ method: "POST", headers: {{ "content-type": "application/json" }},
        body: JSON.stringify({{ email: document.getElementById("email").value.trim(), code: document.getElementById("code").value.trim() }}) }});
      if (!res.ok) throw new Error(await error(res));
      show(msg, "Your account and its data have been deleted.", true);
      document.getElementById("step1").hidden = true;
    }} catch (err) {{ show(msg, err.message, false); button.disabled = false; }}
  }});
</script>
""",
    )
