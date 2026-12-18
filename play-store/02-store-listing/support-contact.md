# Support contact

Status: **MANUAL ACTION REQUIRED** (confirm the address and deploy the support page)

| Play Console field | Value |
|---|---|
| Email address (required, public) | The same address as `SUPPORT_EMAIL` on Render. It is already public on the privacy page; it is not repeated in this repository |
| Website (optional) | `https://memo-3d4p.onrender.com/support`, live **after** the new pages are deployed |
| Phone (optional) | Leave empty |

## In the app

Settings → Legal & support → **Contact support** opens `/support`, which shows the support email (from `SUPPORT_EMAIL`) and answers to common questions. Source: `Backend/app/modules/pages/policies/support.md`.

## Checks

- [ ] `SUPPORT_EMAIL` is set on **both** Render services (`memo-3d4p`, `tasks-singapore`). If it's empty, the pages show a neutral sentence instead of an address.
- [ ] Someone reads that inbox. Google may contact you there, and users send deletion and privacy requests to it.
- [ ] The same address is entered in Play Console → Store settings.

Response handling: see [../11-post-launch/user-support.md](../11-post-launch/user-support.md).
