# Security audit summary

Status: **IN PROGRESS.** Findings re-checked 8 Dec 2026 against the code. Nothing below was fixed in this task; fixes need your approval. Full original audit: [../../PLAY_STORE_READINESS_REPORT.md](../../PLAY_STORE_READINESS_REPORT.md) §6.

| ID | Finding | Severity | Status (8 Dec) | Blocker |
|---|---|---|---|---|
| SEC-1 | Row-level security off on all 29 `public` tables; `anon`/`authenticated` hold SELECT grants (Supabase Data API could expose users, password hashes, sessions, Vault ciphertext) | **Critical** | **OPEN** (from the 7 Dec read-only check; not re-queried) | RB-01 |
| SEC-2 | `JWT_SECRET` falls back to a public default if unset | Critical if unset | **MANUAL:** production value not checked (probing production was correctly refused) | RB-02 |
| SEC-3 | Default admin `admin@rememberly.app` / known password seeded if `ADMIN_PASSWORD` unset | Critical if unset | **MANUAL** | RB-03 |
| SEC-4 | MSG91 inbound token in the webhook URL; it appeared in a shared screenshot | High | **OPEN:** rotate | RB-13 |
| SEC-5 | `/docs` and `/openapi.json` public in production | Medium | **OPEN** | RB-18 |
| SEC-6 | Access/refresh tokens in plain AsyncStorage on the phone | Medium | **OPEN** (backups are off, which limits exposure) | RB-20 |
| SEC-7 | `SMTP_DEBUG` defaults to true (codes logged instead of sent if no provider) | Medium | **MANUAL** | RB-14 |
| SEC-8 | `npm audit`: 22 advisories (2 critical, 8 high), mostly build tooling; backend not scanned (`pip-audit` missing) | Medium | **OPEN** | RB-19 |
| SEC-9 | No backups on the Supabase free plan; losing `VAULT_ENCRYPTION_KEYS` makes all Vault data unreadable | High (availability) | **MANUAL** | RB-16 |
| SEC-10 | Public-profile abuse has no in-app report/block | Medium (policy) | **OPEN** | RB-10 |

## Verified as good (PASS)

- No secrets committed: `.env`, keystores and `keystore.properties` are git-ignored; scan of tracked files found none (7 Dec; re-run before committing: [security-fixes-checklist.md](security-fixes-checklist.md)).
- HTTPS for all production traffic; cleartext off in release; HTTP redirects to HTTPS.
- Passwords Argon2; PIN, sessions and codes hashed; Vault encrypted (Fernet) with key rotation support (`VAULT_ENCRYPTION_KEYS` list).
- Every user-data route requires sign-in and is scoped to the user (tests: `test_users_cannot_touch_each_others_tracks`, `test_reminder_track_must_belong_to_the_user`, `test_vault_token_is_bound_to_its_user`).
- Admin routes require the ADMIN role at router level.
- Rate limits on sign-in, codes, Vault PIN, user search, WhatsApp asks.
- `allowBackup=false`; only the launcher activity and system-guarded library services are exported.
- Policy pages: all text HTML-escaped; links limited to https/mailto/site paths (tests in `Backend/tests/test_policy_pages.py`).
