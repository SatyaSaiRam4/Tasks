# Community Guidelines

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/community-guidelines.md`](../../Backend/app/modules/pages/policies/community-guidelines.md) |
| Public page | `https://tasks-wvlv.onrender.com/community-guidelines` |
| Status | **IN PROGRESS.** Written and tested locally (8 Dec 2026). **Not live until the backend is deployed** (needs your approval) |
| In the app | Settings → Legal & support → Community guidelines |

Edit the text only in the source file above: the web page is rendered from it, so the two can't drift apart. Placeholders `{{contact}}` (support email) and `{{developer}}` (developer name) are filled in by the server from `SUPPORT_EMAIL` and `DEVELOPER_NAME`.

## What exists today (verified)

| Capability | Exists? | Evidence |
|---|---|---|
| Public profile, off by default | Yes | `UserSettings.is_public_profile` default false |
| Profile found only by exact User ID, only by signed-in users, 20 searches/min | Yes | `Backend/app/modules/users/router.py` `/search` |
| Choosing what a public profile shows (photo, streaks, badges) | Yes | `SettingsScreen.tsx` Privacy toggles |
| **In-app "Report" button** | **No** | none in `MyApp/src` |
| **In-app "Block user"** | **No** | none |
| Admin can see users | Yes | `MyApp/src/modules/admin`, `Backend/app/modules/admin` |
| Admin can disable (suspend) and re-enable an account | Yes | `POST /api/v1/admin/users/{id}/disable` and `/enable` (`Backend/app/modules/admin/router.py`) |
| Admin can remove one user's photo or turn off their public profile | **No** dedicated tool | — |
| WhatsApp STOP | Yes | `Backend/app/modules/whatsapp/service.py` |

The guidelines describe the in-app Report and Block (on a found profile, ⋯ menu), the review hold after several reports, unblocking in Settings, and email for WhatsApp misuse. Users accept them before their profile can go public.

## Google Play User Generated Content policy

Google's [UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937) asks apps with user-generated content to provide **in-app** reporting of objectionable content and users, and blocking where users interact. Public profile names and photos are user-generated content that other users can see, so email-only reporting may not be accepted. See [../05-app-content/user-generated-content.md](../05-app-content/user-generated-content.md) and [../RELEASE_BLOCKERS.md](../RELEASE_BLOCKERS.md) RB-10.

**OWNER DECISION REQUIRED:** (a) add "Report profile" and "Block" to the profile screen with an admin review list, or (b) limit what public profiles show (for example no photo), or (c) keep it as is and accept the review risk.
