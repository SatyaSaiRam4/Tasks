# Privacy Policy

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/privacy.md`](../../Backend/app/modules/pages/policies/privacy.md) |
| Public page | `https://tasks-wvlv.onrender.com/privacy` |
| Status | **IN PROGRESS.** Written and tested locally (8 Dec 2026). **Not live until the backend is deployed** (needs your approval) |
| In the app | Settings → Legal & support → Privacy policy; linked under the sign-up and sign-in buttons |

Edit the text only in the source file above: the web page is rendered from it, so the two can't drift apart. Placeholders `{{contact}}` (support email) and `{{developer}}` (developer name) are filled in by the server from `SUPPORT_EMAIL` and `DEVELOPER_NAME`.

## What it covers (checked against the code)

| Topic | Section | Evidence |
|---|---|---|
| Developer identification and contact | intro, Contact | `DEVELOPER_NAME`, `SUPPORT_EMAIL` (`Backend/app/core/config.py`) |
| Name, email, password hash, time zone, User ID | Information you give us | `Backend/app/modules/auth/models.py` (`User`) |
| Google Sign-In (name, email, Google account ID only) | Information you give us | `Backend/app/integrations/google.py` (`sub`, `email`, `name`) |
| Plans, tasks, reminders, streaks, settings, profile photo | Information you give us | `tracks`, `actions`, `reminders`, `streaks`, `users` models |
| Vault notes, photos, voice notes; PIN hash | Information you give us; How data is stored | `Backend/app/modules/vault/` (Fernet with a server key; `reset_pin` proves it isn't end-to-end) |
| WhatsApp numbers, consent records, inbound log (7 days, masked) | WhatsApp reminders | `Backend/app/modules/whatsapp/models.py`, `maintenance/service.py` |
| Paused rewards (payout phone number) and no payments | Information you give us | `Backend/app/modules/wallet/models.py`; `REWARDS_ENABLED`, `PLAN_PURCHASE_ENABLED` |
| Sessions, codes, server logs with IP | Information collected when you use Memo | `RefreshSession`, code tables, uvicorn access logs, `core/rate_limit.py` |
| Notifications, microphone, approximate location, photos | Permissions on your phone | release manifest; `MyApp/src/modules/satya/weather.ts` (rounded to 2 decimals, sent to Open-Meteo from the phone) |
| Public profile | Public profile | `UserSettings.is_public_profile` (off by default), `users/router.py` `/search` (requires sign-in) |
| Service providers | Who helps us; Third-party services | `Backend/app/integrations/*`, `weather.ts` |
| Encryption in transit and at rest | How data is stored | HTTPS only; Vault Fernet; hashes; database disk encryption by Supabase (**MANUAL VERIFICATION REQUIRED**) |
| Offline copy and widgets | On your phone | `MyApp/src/api/persistCache.ts` (Vault excluded, cleared on sign-out), `MyApp/src/widget` |
| Retention | How long we keep information | `Backend/app/modules/maintenance/service.py`; see [data-retention-policy.md](data-retention-policy.md) |
| Deletion and rights | Your choices and rights | in-app `DeleteAccountScreen.tsx`, `/account/delete` |
| Children | Children | see [children-privacy.md](children-privacy.md) |
| International processing | How data is stored | database region `ap-south-1` (Mumbai) read from the local `.env`. **Verify** in Supabase → Project settings |
| Changes and effective date | Changes to this policy | Effective date 8 December 2026 |

## Deliberately not claimed

- "All data is encrypted at rest by Memo" (only the Vault is).
- "End-to-end encryption" (the server holds the Vault key).
- "We never share data" with no qualification. The policy names every provider, and says the YES request shows the user's name to the recipient.
- A response time for privacy requests (not decided).

## Owner approvals needed

- [ ] Developer name (`DEVELOPER_NAME`) matches the Play listing.
- [ ] Confirm the database region sentence after checking Supabase.
- [ ] Confirm the Supabase at-rest encryption sentence (Supabase states that it encrypts data at rest; check their current security page).
- [ ] Legal review recommended (no lawyer has reviewed this text). In particular, India's Digital Personal Data Protection Act may apply if you or your users are in India; see [children-privacy.md](children-privacy.md).
