# Release blockers

> **Updated 8 Dec 2026:** most of the blockers below are now fixed in code. The current status of each one is in `PLAY_STORE_READINESS_REPORT.md`, section 0.

Re-checked 8 Dec 2026 against the code and the 7 Dec audit ([../PLAY_STORE_READINESS_REPORT.md](../PLAY_STORE_READINESS_REPORT.md)). **None of these is resolved.** An item is closed only when its acceptance check has actually been run. Priorities: **P0** must be fixed before the first production release (most also before closed testing) · **P1** fix during the closed test · **P2/P3** after launch.

## P0

### RB-01 · Database readable through Supabase's public API
- **Description:** row-level security is off on all 29 `public` tables, and `anon`/`authenticated` have SELECT grants. With the Data API on, anyone with the project's public anon key could read users, password hashes, sessions, Vault ciphertext, WhatsApp numbers.
- **Evidence:** read-only queries of `pg_tables.rowsecurity` and `information_schema.role_table_grants` on production, 7 Dec 2026.
- **Status:** OPEN · **Priority:** P0 (critical security)
- **Fix:** turn off the Data API in Supabase; migration enabling RLS and revoking grants ([08-security/database-security.md](08-security/database-security.md)).
- **Files:** new `Backend/alembic/versions/<rev>_lock_public_schema.py`
- **Acceptance:** 0 tables without RLS, 0 grants to anon/authenticated, REST call with the anon key returns no rows, app works.
- **Manual:** Supabase dashboard change; approve the migration and deployment.

### RB-02 · JWT secret not verified
- **Description:** if `JWT_SECRET` is unset, tokens are signed with a public default, so anyone could forge a login.
- **Evidence:** `Backend/app/core/config.py` (default value); production not checked (probing production was refused, correctly).
- **Status:** MANUAL VERIFICATION REQUIRED · **Priority:** P0
- **Fix:** confirm a long random value on both Render services; add a start-up check that refuses the default.
- **Files:** `Backend/app/core/config.py`
- **Acceptance:** both services show a set value; the server won't start with the default.
- **Manual:** Render dashboard (both accounts).

### RB-03 · Default admin credentials
- **Description:** the server creates an admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`, falling back to a known email and password.
- **Evidence:** `Backend/app/core/config.py`, `Backend/app/modules/auth/service.py` (admin seeding).
- **Status:** MANUAL VERIFICATION REQUIRED · **Priority:** P0
- **Fix:** confirm a strong `ADMIN_PASSWORD`; change the admin password if it was ever the default; don't seed without a password.
- **Files:** `Backend/app/core/config.py`, `Backend/app/modules/auth/service.py`
- **Acceptance:** signing in with the default credentials fails (test case I2).
- **Manual:** Render; sign in once to check.

### RB-04 · WhatsApp YES/STOP doesn't work in production
- **Description:** both MSG91 webhooks ("MemoWhatsup", "Memo WhatsApp Inbound") were **Disabled**, so replies never reach Memo: numbers stay unverified, STOP isn't recorded, no automatic answer.
- **Evidence:** MSG91 webhook screen (user screenshots); `whatsapp_inbound_log` empty since 4 Dec. Server side verified working (token accepted, payload parsing tested).
- **Status:** OPEN (as of the last check) · **Priority:** P0 for advertising WhatsApp. The store listing currently **leaves WhatsApp out** for this reason
- **Fix:** enable both webhooks in MSG91 and press Update; rotate the token (RB-13).
- **Files:** none
- **Acceptance:** test cases H1–H4 pass on production.
- **Manual:** MSG91 dashboard; a second phone.

### RB-05 · Phone screenshots missing
- **Description:** Play needs 2–8 phone screenshots. Icon and feature graphic are done.
- **Evidence:** `play-store/04-graphics/screenshots/phone/` is empty.
- **Status:** MISSING · **Priority:** P0
- **Fix:** capture from the real app with demo data ([04-graphics/asset-checklist.md](04-graphics/asset-checklist.md)).
- **Files:** `play-store/04-graphics/screenshots/phone/*.png`
- **Acceptance:** 4–8 PNGs, 9:16, sides 320–3840 px, no real personal data.
- **Manual:** approve a temporary local-API debug build, or capture on your phone with the demo account.

### RB-06 · Reviewer account not created
- **Description:** the app is entirely behind sign-in; sign-up needs an emailed code; the Vault needs a PIN.
- **Evidence:** `Backend/app/modules/auth/router.py`, `vault/router.py`.
- **Status:** MISSING · **Priority:** P0
- **Fix:** [06-reviewer-access/reviewer-account-setup.md](06-reviewer-access/reviewer-account-setup.md).
- **Files:** none
- **Acceptance:** a clean install signs in with the reviewer credentials and opens the Vault with the test PIN.
- **Manual:** create the account (production data: yours to approve); enter the credentials only in Play Console.

### RB-07 · Google Sign-In for Play-signed installs
- **Description:** Play re-signs the app; Google Sign-In fails until an Android OAuth client exists for the **app signing key** SHA-1.
- **Evidence:** `@react-native-google-signin/google-signin`; signing setup in `MyApp/android/app/build.gradle`.
- **Status:** BLOCKED (needs the first upload) · **Priority:** P0
- **Fix:** [10-play-console-guide/app-signing.md](10-play-console-guide/app-signing.md) step 17.
- **Files:** none
- **Acceptance:** test case A5 passes on an internal-testing install.
- **Manual:** Play Console + Google Cloud Console.

### RB-08 · Closed test (12 testers × 14 days)
- **Description:** required before production for personal accounts created after 13 Nov 2023.
- **Evidence:** [Play Help](https://support.google.com/googleplay/android-developer/answer/14151465).
- **Status:** MISSING · **Priority:** P0
- **Fix:** [07-testing/closed-testing.md](07-testing/closed-testing.md).
- **Acceptance:** "Apply for production" available, then production access granted.
- **Manual:** recruit testers; confirm your account type.

### RB-09 · New policy pages and app links not live
- **Description:** the new pages (`/terms`, `/data-retention`, `/community-guidelines`, `/whatsapp-consent`, `/support`, `/licenses`) and the improved `/privacy` and `/account/delete` exist only locally; the app's new legal links need a new build; the privacy policy must name the developer.
- **Evidence:** this change set (uncommitted); `curl` of `/terms` on production would return 404 today.
- **Status:** IN PROGRESS · **Priority:** P0
- **Fix:** review and commit; set `DEVELOPER_NAME` (and confirm `SUPPORT_EMAIL`) on both Render services; merge to `main` (deploys); rebuild the AAB.
- **Files:** `Backend/app/modules/pages/*`, `Backend/app/core/config.py`, `MyApp/src/modules/auth/screens/*`, `MyApp/src/modules/settings/screens/SettingsScreen.tsx`
- **Acceptance:** every URL in [03-legal-and-policies/public-policy-urls.md](03-legal-and-policies/public-policy-urls.md) returns 200; developer name and email shown; links work from the Play build.
- **Manual:** approve commit, Render settings and deployment.

### RB-10 · Public profiles have no in-app report or block
- **Description:** profile names and photos are user content visible to other users; Google's UGC policy expects in-app reporting (and blocking where users interact). Today reports are by email only, and the docs say so honestly.
- **Evidence:** no report/block code in `MyApp/src`; [Play UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937).
- **Status:** OWNER APPROVAL REQUIRED · **Priority:** P0 (review risk)
- **Fix:** choose option A (report + block), B (limit profile content) or C (accept risk) in [05-app-content/user-generated-content.md](05-app-content/user-generated-content.md).
- **Files:** `Backend/app/modules/users/`, `MyApp/src/modules/discover/`, admin screens (option A)
- **Acceptance:** decision recorded; for A, a profile can be reported and blocked in the app and reports appear for the admin.
- **Manual:** decision.

### RB-12 · Target audience decision
- **Description:** the terms say 13+ (parental permission under 18); the recommendation is 18+. Play's target audience, terms and privacy policy must match. India's DPDP Act may require verifiable parental consent for under-18s.
- **Evidence:** [03-legal-and-policies/children-privacy.md](03-legal-and-policies/children-privacy.md).
- **Status:** OWNER APPROVAL REQUIRED · **Priority:** P0 (the form can't be completed without it)
- **Fix:** decide; if 18+, update two lines in `terms.md` and `privacy.md`.
- **Files:** `Backend/app/modules/pages/policies/terms.md`, `privacy.md`
- **Acceptance:** Play form, terms and privacy policy say the same age.
- **Manual:** decision; legal advice recommended.

## P1

| ID | Description | Evidence | Status | Fix | Files | Acceptance | Manual |
|---|---|---|---|---|---|---|---|
| RB-11 | "Ring like an alarm" silently degrades when full-screen access is off (Android 14+); Play declaration "Alarm" needed | no `canUseFullScreenIntent` in `MyApp/src` | OPEN | Check and prompt; declare in Play Console | `MyApp/src/notifications/index.ts`, `ReminderEditorScreen.tsx` | Test case E3 shows an explanation and a route to settings | Declaration |
| RB-13 | MSG91 inbound secret exposed in a screenshot | `Backend/app/modules/whatsapp/router.py` (`?token=`) | OPEN | Rotate on both services and both webhooks | — | Old token rejected | Render + MSG91 |
| RB-14 | `SMTP_DEBUG` default true; email provider unverified | `Backend/app/core/config.py`, `integrations/email.py` | MANUAL | Set `false`; confirm provider; optionally change the default | `config.py` | Code emails arrive, not in logs | Render |
| RB-15 | Razorpay SDK bundled but unused | `MyApp/package.json`; `PLAN_PURCHASE_ENABLED=false` | OWNER DECISION | Remove from the Play build, or keep and confirm it sends nothing | `MyApp/package.json`, `subscriptions/checkout.ts` | Decision; if kept, traffic check | Decision |
| RB-16 | No backups; Vault key backup | Supabase free plan; `VAULT_ENCRYPTION_KEYS` | MANUAL | Scheduled `pg_dump`; offline key and keystore backups | — | One restore tested | Ops |
| RB-17 | No real-device test results | [07-testing/manual-test-cases.md](07-testing/manual-test-cases.md) | MISSING | Run on the Play build across Android versions | — | All P0 cases pass | Testing |

## P2 / P3

| ID | Description | Priority | Fix |
|---|---|---|---|
| RB-18 | `/docs` and `/openapi.json` public in production | P2 | Disable outside development (`Backend/app/main.py`) |
| RB-19 | 22 npm advisories (build tooling); backend not scanned | P2 | Update tooling after approval; run `pip-audit` |
| RB-20 | Tokens in plain AsyncStorage | P2 | Keystore-backed storage (new dependency, approval) |
| RB-21 | R8/minify off | P2 | Enable and test (`MyApp/android/app/build.gradle`) |
| RB-22 | Unused `FOREGROUND_SERVICE` permission; 5 ruff style findings | P3 | `tools:node="remove"`; `ruff --fix` |
| RB-23 | Open-source notices summarise transitive libraries | P3 | Add a generated notices list (new build plugin, approval) |
