# Memo – Google Play Readiness Report

Audit date: 7 December 2026 · Branch `man` (commit `3928f7c` and later).
**Updated 8 December 2026 after the fixes: see section 0 for the current status of every finding.** Sections 1–18 are the original audit, kept for reference; where they disagree with section 0, section 0 is current.

Legend: **PASS** verified and ready · **FAIL** missing or not working · **WARNING** needs improvement · **MANUAL** needs checking outside the repository · **N/A** not relevant.
Priorities: **P0** release blocker or critical security issue · **P1** important · **P2** recommended · **P3** optional.

No secret values appear in this report.

---

## 0. Status after the fixes (8 December 2026)

Statuses: **RESOLVED** fixed in code and tested · **MANUAL ACTION REQUIRED** a step outside the repository · **OWNER APPROVAL REQUIRED** your decision · **NOT RESOLVED** still open · **NOT APPLICABLE**.
Nothing was deployed, no production migration was run, no production setting or account was changed, no WhatsApp message was sent, and the upload key was not touched.

### 0.1 Every finding

| ID | Finding | Status | What was done / what's left |
|---|---|---|---|
| SEC-1 | RLS off; `anon`/`authenticated` could read all tables | **RESOLVED in code · MANUAL ACTION REQUIRED** | Migration `b7e1c3d9f4a2`: RLS on every public table, all table/sequence/function grants and default privileges revoked from `anon`/`authenticated`. It stops (changing nothing) if the migrating role doesn't own every table, so the backend can't lock itself out. Tested on a copy that imitates Supabase (roles with grants, non-superuser owner): `anon` went from 29 readable tables to 0, every table has RLS, the owner kept full access (the full backend suite, 176 tests at that point, passed as that owner), and new tables aren't granted. Regression tests: `tests/test_database_security.py`. **Left:** your approval to deploy (the Render start command runs `alembic upgrade head`), then turn off the Data API and check (§0.4). |
| SEC-2 | Default JWT secret fallback | **RESOLVED in code · MANUAL ACTION REQUIRED** | No default any more. In production (`APP_ENV=production` or Render's `RENDER=true`) the server refuses to start if `JWT_SECRET` is missing, shorter than 32 characters, or the old default. Tests: `test_production_hardening.py`. **Left:** confirm the value on both Render services before deploying. If it was ever the default, rotating it signs everyone out once (approval needed). |
| SEC-3 | Default admin `Admin@123` | **RESOLVED in code · MANUAL ACTION REQUIRED** | No default email or password. An admin is created only when both are set and the password has 12+ characters and isn't the old default. Existing accounts are never changed. At start-up the server logs a critical warning (no data change) if any admin still has the old default password. Production refuses to start with a weak `ADMIN_PASSWORD`. **Left:** check the start-up log after deploying; change any flagged admin's password. |
| SEC-4 | Webhook token exposed in URLs and screenshots | **RESOLVED in code · MANUAL ACTION REQUIRED** | Token compared in constant time. Two tokens accepted during rotation (`NEW,OLD`). `token=`, `code=`, `password=`, `secret=` and `key=` values are masked in all access and app logs (`app/core/log_redaction.py`). **Left:** rotate the token with your approval (PLAY_STORE.md §6 step 4). |
| SEC-5 | `/docs` and `/openapi.json` public | **RESOLVED** | Hidden in production unless `EXPOSE_API_DOCS=true`. Takes effect on deploy. |
| SEC-6 | Tokens in plain AsyncStorage | **RESOLVED** (device test pending) | New `MemoSecureStore` native module: AES-256-GCM with a key in the Android Keystore; no new dependency. Existing sign-ins move over once on the first start, and the plain copies are deleted. If the Keystore fails, tokens are never written in plain text; the user signs in again next time. Jest tests: `__tests__/secureStorage.test.ts`. **Not tested on a real device** (§0.5). |
| SEC-7 | Email codes printed to logs | **RESOLVED** | `SMTP_DEBUG` defaults to off and is forced off in production. Production refuses to start without an email provider. |
| SEC-8 | Dependency advisories | **RESOLVED** (low-risk remainder accepted) | Backend: `pip-audit` finds **no** known vulnerabilities in `requirements.txt` or `requirements-dev.txt`. npm: targeted `overrides` for build tools only; 22 → 13 advisories, 0 critical; nothing in the app bundle affected (§0.10). |
| PLAY-1 | 12 testers for 14 days | **MANUAL ACTION REQUIRED** | Closed testing track, 12+ opted-in testers, 14 days in a row. |
| PLAY-2 | Store graphics | **RESOLVED** (screenshots MANUAL) | `play-store/04-graphics/app-icon/icon-512x512.png` and `feature-graphic/feature-1024x500.png` exist. Phone screenshots must be captured from a device (list in PLAY_STORE.md §2). |
| PLAY-3 | Google sign-in for Play-signed installs | **MANUAL ACTION REQUIRED** | Add an Android OAuth client with the Play App Signing SHA-1 after the first upload. |
| PLAY-4 | Reviewer access | **MANUAL ACTION REQUIRED · OWNER APPROVAL REQUIRED** | No bypass added (on purpose). Steps to create a normal reviewer account and fill App access: PLAY_STORE.md §4. Creating that account needs your approval. No credentials are in the repository. |
| PLAY-5 / FUNC-1 | Full-screen intent unchecked | **RESOLVED in code · MANUAL ACTION REQUIRED** | New `MemoAlarm` native module: `canUseFullScreenIntent()` on Android 14+, and a link to Memo's "Full-screen notifications" setting. After saving a reminder Memo asks once, most important first: notifications off, then exact alarms off, then full-screen off for an alarm reminder. Each prompt says what happens if declined (the reminder still arrives, late or as a normal notification). Settings shows live status rows. **Left:** the Play Console declaration (text in PLAY_STORE.md §4). |
| PLAY-6 | UGC: no report or block | **RESOLVED** (device test pending) | Report (name/ID, photo, spam, other, optional note) and Block on a found profile (⋯ menu). Unblock in Settings → Privacy → Blocked people. Server rules: one open report per reporter and profile; 10 reports a day plus a burst limit; blocks hide profile and photo both ways; a profile reported by 3 different people is hidden until reviewed; the guidelines must be accepted before going public. Admin → Reports: dismiss, hide photo, reset name and ID, make private, lock public profile, disable account, and lift limits. Profiles stay private by default. Tests: `tests/test_moderation.py` (9). Guidelines, privacy and retention pages updated. |
| PLAY-7 | Play Console forms | **MANUAL ACTION REQUIRED** | Every answer is in PLAY_STORE.md §4. Data safety was re-checked: Open-Meteo location declared as shared and not ephemeral; MSG91 declared shared unless you treat it as a service provider. |
| PLAY-8 | Razorpay SDK in the Play build | **RESOLVED** | `MyApp/react-native.config.js` leaves the native SDK out of Android builds (`MEMO_WITH_RAZORPAY=1` puts it back). Verified: no `com/razorpay` classes in the new AAB. Checkout already loads it only when present. `PLAN_PURCHASE_ENABLED` and `REWARDS_ENABLED` are both false: no plan purchase, checkout, wallet or payout shows in the release build. |
| OPS-1 | MSG91 webhooks disabled | **MANUAL ACTION REQUIRED** | Code verified: YES/STOP handling, token check, consent required before every send, duplicate protection across both servers (unique message IDs inbound, unique key per reminder outbound), auto-replies, failures recorded. Turning the webhooks on is a production change: steps in PLAY_STORE.md §6. Until then, the listing keeps WhatsApp out (marked lines). |
| FUNC-2 | Dark mode ignores system | **NOT APPLICABLE** | Memo's own fixed theme, by design. |
| FUNC-3 | APKPure → Play updates | **MANUAL ACTION REQUIRED** | Tell those users to uninstall first. |
| FUNC-4 | Real-device checks | **MANUAL ACTION REQUIRED** | §0.5. |
| IMP-1 | R8 off | **NOT RESOLVED** (optional) | Not changed; turning it on needs a full device test pass. |
| IMP-2 | Terms of use | **RESOLVED** | `/terms`, linked on sign-in, sign-up and Settings. |
| IMP-3 | Database and Vault key backups | **MANUAL ACTION REQUIRED** | Ops task. |
| IMP-4 | Lint findings | **RESOLVED** | `ruff check app tests` is clean. Five older migration files still have import-order notes (style only). |
| IMP-5 | Fail fast on missing settings | **RESOLVED** | See SEC-2. Names only are logged, never values. |
| IMP-6 | Uptime monitor | **MANUAL ACTION REQUIRED** | Optional. |

### 0.2 Readiness by stage

| Stage | Ready? | What's needed first |
|---|---|---|
| 1. Create the app in Play Console | **Yes** | Package `com.memomelo.app` is fixed for ever; fill §1 of PLAY_STORE.md. |
| 2. Internal testing | **Yes, after the backend is deployed** | Approve and deploy this branch (it runs both migrations), confirm the Render settings in §0.4 first, and upload the AAB. |
| 3. Closed testing | **After the manual steps** | Data API off and checked (SEC-1). Play Console forms done (PLAY-7, FSI declaration). Reviewer account (PLAY-4). Play-signing OAuth client (PLAY-3). Screenshots. |
| 4. Production access | **Not yet** | 12 testers for 14 days (PLAY-1); the real-device checks in §0.5 pass. |
| 5. Public release | **Not ready** | Everything above. The production database stays readable through Supabase's API until the migration is deployed and the Data API is off. Do not publish before that. |

### 0.3 Changes made

**Security**
- `Backend/alembic/versions/2026_12_08_1000-b7e1c3d9f4a2_lock_public_schema.py`: RLS and revoked grants.
- `Backend/app/core/config.py`: no default secrets; `APP_ENV`/`IS_PRODUCTION`; validation at start-up; `EXPOSE_API_DOCS`.
- `Backend/app/core/log_redaction.py` (new) and `Backend/app/main.py`: masking secrets in logs; docs hidden.
- `Backend/app/modules/auth/service.py`: safe admin seeding; default-password warning.
- `Backend/app/modules/whatsapp/service.py` and `router.py`: constant-time token check, rotation.
- App: `MyApp/src/utils/storage.ts`, `MyApp/android/.../MemoSecureStoreModule.kt` (new), `AppReloadPackage.kt`.

**User-generated content**
- `Backend/alembic/versions/2026_12_08_1200-c8f2d4a6e1b9_profile_reports_and_blocks.py`: reports, blocks, moderation flags; RLS on both new tables.
- Backend: `Backend/app/modules/users/moderation.py` (new), plus users `models.py`, `service.py`, `router.py`, `schemas.py` and admin `router.py`, `schemas.py`.
- App:
  - `MyApp/src/modules/users/GoPublic.tsx` (new), `usersApi.ts`
  - `discover/screens/DiscoverScreen.tsx`, `settings/screens/SettingsScreen.tsx`
  - `admin/screens/AdminReportsScreen.tsx` (new), `adminApi.ts`, `AdminDashboardScreen.tsx`
  - `navigation/RootNavigator.tsx`, `api/baseApi.ts`

**Alarms**
- `MyApp/android/.../MemoAlarmModule.kt` (new)
- `MyApp/src/notifications/index.ts`
- `reminders/screens/ReminderEditorScreen.tsx`
- `SettingsScreen.tsx`

**Monetization**
- `MyApp/react-native.config.js` (new)
- `MyApp/android/app/build.gradle` (comment only)

**Policies**
- `Backend/app/modules/pages/policies/community-guidelines.md`, `privacy.md`, `data-retention.md`: report, block, retention.
- Earlier, from the publishing kit: `/terms` and the other policy pages, and `LegalNote.tsx` on sign-in and sign-up.

**Tests**
- Backend:
  - `test_database_security.py` (4), `test_moderation.py` (9), `test_production_hardening.py` (17)
  - `test_policy_pages.py`: one check updated for the in-app report
  - `conftest.py`: new tables
  - Existing tests that turn on a public profile now also accept the guidelines
- App: `__tests__/secureStorage.test.ts` (4).

**Store documents**
- `PLAY_STORE.md`: listing text without absolute claims, App access, target audience, Data safety, FSI text, permissions, release notes, and the MSG91, Render and Supabase steps.
- `play-store/03-legal-and-policies/community-guidelines.md`: one note updated.

### 0.4 Manual configuration still needed (in this order)

1. **Render, both services:** check before deploying, changing nothing without your approval.
   - Check `JWT_SECRET`, `VAULT_ENCRYPTION_KEYS`, an email provider, and `ADMIN_PASSWORD` if `ADMIN_EMAIL` is set (PLAY_STORE.md §6 step 5).
   - A missing or weak value stops the new version from starting; Render keeps the old one running.
2. **Deploy (approval needed):** merging to `main` deploys. The start command runs migrations `b7e1c3d9f4a2` and `c8f2d4a6e1b9` on the production database.
   - The lock-down stops harmlessly if the backend's database user doesn't own every table. If that happens, tell me the error and nothing else is affected.
3. **Supabase:** turn off the Data API, then check with the anon key that `/rest/v1/users` fails.
4. **Exposure check (incident checklist):** git history has no Supabase key and the app never contained one, so the anon key was never shipped by Memo. Supabase still publishes the anon key for its own clients, so still do these:
   - Supabase → Logs → API (PostgREST): look for any `/rest/v1/` requests since the project started; there should be none.
   - If there are any:
     - rotate the project's API keys (anon and service role) in Supabase;
     - rotate `JWT_SECRET` (signs everyone out);
     - consider rotating `VAULT_ENCRYPTION_KEYS` only with a re-encryption plan (the Vault ciphertext could have been read, but not without the key);
     - review admin accounts;
     - assess whether users must be told under applicable law (India DPDP Act).
5. **MSG91:** turn on both webhooks, test YES/STOP with your own phone, then rotate the inbound token (PLAY_STORE.md §6 step 4).
6. **Play Console:** create the app, fill every App content form from PLAY_STORE.md §4 (including the FSI declaration), and add the reviewer account. Upload the AAB to Internal testing. Then add the Play signing SHA-1 to Google Cloud (PLAY-3).
7. **Owner decisions:** made on 8 Dec 2026 (18+ audience, monetization off, targeted npm fixes, pip-audit; WhatsApp first off, then turned **on** for this release). See §0.10 and §0.11.

### 0.5 Not tested on a real device (do before closed testing)

Automated tests and builds only. Nothing was run on a phone for this update. Check on Android 14 or 15, and on one older phone:
- Sign-in survives an app restart. After updating from the current APK, the user is still signed in (token migration).
- An alarm reminder over the lock screen. With "Full-screen notifications" off, the prompt appears, the settings link opens, and the alarm still rings as a normal notification.
- Notifications denied: the prompt and the Settings row appear, and the link works.
- Report and block from Search. Unblock in Settings. Admin → Reports actions.
- Turning on the public profile shows the guidelines once.

### 0.7 Final checks, second pass (8 Dec 2026)

**Changes made in this pass**
- **Public profiles made public before the guidelines existed:**
  - The server now hides any public profile whose owner hasn't accepted the Community Guidelines: it's left out of search, its photo isn't served to others, and it can't be reported.
  - Nothing is changed or deleted: the owner's setting stays on. Settings and Search tell them "Hidden until you accept the Community Guidelines", and a tap shows the guidelines. Accepting makes the profile visible again.
  - This is enforced on every request, so no data migration is needed. Test: `test_profiles_public_before_the_guidelines_stay_hidden_until_accepted`.
- **WhatsApp release switch (app):**
  - New `WHATSAPP_REMINDERS_ENABLED` in `MyApp/src/config/env.ts`, **false** in this build. New reminders don't offer "Also send on WhatsApp".
  - A reminder that already has a number still shows it, so editing it doesn't silently remove the number.
  - The Why Memo table, the welcome-story line and the feature summary leave WhatsApp out, and the "premium feature" line is gone.
- **WhatsApp sending switch (server):** new `WHATSAPP_SENDING_ENABLED` (default **true**, so production is unchanged until you set it).
  - When false, no WhatsApp message of any kind is sent. YES/STOP replies are still recorded.
  - Reminders that fall due while paused are closed as "not requested", so nothing goes out late after a resume.
  - Test: `test_whatsapp_sending_kill_switch`.
- **Claims:** the alarm text ("until you press Stop, for up to the length set in Settings") and the Why Memo row ("Rings loudly like an alarm") no longer promise ringing until stopped. Delete account no longer mentions payouts while rewards are off.
- **Manifest:** removed the notification library's unused, untyped foreground service and the `FOREGROUND_SERVICE` permission. Memo never starts a foreground service, so Play needs no foreground-service declaration.
- **PROJECT.md:** new "Built vs. in the current release" table, and the intro bullets no longer present paused features as live.
- **PLAY_STORE.md:** WhatsApp removed from the description, screenshots, release notes and reviewer note. Data safety gained notes on Google's "collected" and "shared" definitions, public profiles, MSG91 receiving the sender's name, and server-log IP addresses.

**1. Disabled monetization (checked in code)**
- Every wallet, money, ₹, payout and plan surface is behind `REWARDS_ENABLED` or `PLAN_PURCHASE_ENABLED` (both false):
  - Home "Earn money with streaks"
  - Profile menu Wallet
  - badge ₹ rewards and their congratulation text
  - welcome story money line
  - tour step 5
  - Why Memo row
  - Settings "WhatsApp plan" row
  - plan screen price and checkout
  - background wallet fetch
- The Wallet and plan screens are still registered in navigation, but nothing in the release opens Wallet. The plan screen opens only from the WhatsApp section of the editor, and there it says "coming soon" with no price.
- Melo's tips contain no money text. The server refuses redeeming (`REWARDS_ENABLED` server default false).

**4. npm advisories (22, `npm audit --omit=dev`)**
- **Where they come from:**
  - The React Native CLI and Metro dev server: `shell-quote`, `ws`, `body-parser`, `launch-editor`, `joi`, `qs`, `fast-xml-parser`, `terser`.
  - Build plugins and codegen pulled in by `react-native-notify-kit` and `@ant-design/react-native`: `cross-spawn`, `xcode`, `uuid`, `braces`, `micromatch`, `jscodeshift`, `glob`, `rimraf`, `temp`, `decode-uri-component`, `source-map-resolve`.
  - All are Node-only and none is in the Hermes app bundle. **Production exposure: none.**
- **Developer-machine and build exposure (low):**
  - While `npm start` (Metro on port 8081) runs, `ws` and `body-parser` allow a denial of service from the local network.
  - `cross-spawn` and `launch-editor` problems are Windows-only. `shell-quote` and `fast-xml-parser` need attacker-controlled input to the CLI.
  - Builds run on your own Linux machine with no untrusted input.
- **Why not a plain `npm audit fix`:** the dry run shows it also upgrades two libraries that ship in the app:
  - `react-native-notify-kit` 10.8.0 → 10.10.3, which drives every reminder and alarm
  - `@ant-design/react-native` 5.4.3 → 5.5.0

  `--force` would downgrade `@ant-design/react-native` to 4.x and `jest` to 19 (breaking).
- **Recommended (OWNER APPROVAL REQUIRED):**
  1. Add `overrides` in `MyApp/package.json` for the build-tool packages only, to their patched versions: `shell-quote` ≥1.12.0, `ws` 6.2.7 / 7.5.14, `body-parser` ≥2.4.0, `launch-editor` ≥2.14.2, `joi` ≥17.13.9, `qs` ≥6.17.1, `fast-xml-parser` ≥5.12.1, `terser` ≥5.51.4, `cross-spawn` ≥7.1.2. Run `npm install`, the tests and `bundleRelease`.
  2. Upgrade `react-native-notify-kit` to 10.10.3 separately, with a full alarm test on a phone.
  3. Leave the codegen and jest chains until React Native, ant-design or jest release fixed versions.

**5. Backend pip-audit:** **not run.** `pip-audit` isn't installed, and installing it needs your approval. It would go into a separate throwaway environment, not the app's requirements.

**6. Data safety:** re-checked against Google's definitions; corrections are in PLAY_STORE.md §4. Remaining OWNER choices:
- whether to treat MSG91 as a service provider (if not, Phone number, Name and Other in-app messages are shared);
- whether to over-declare server-log IP addresses.

**7. Privacy policy, terms and listing claims:** no unsupported claim found.
- **Deletion:** names what is kept (YES/STOP answers without a name) and that backups and logs expire on providers' schedules.
- **Sharing:** names each provider and Open-Meteo.
- **Encryption:** in transit; the Vault is encrypted with a server-held key and is "not end-to-end".
- **Reliability:** the terms say Memo isn't an emergency alert system and that delivery depends on the phone.
- The listing's absolute claims were removed in the first pass, and the alarm wording in this pass.

**8. Can WhatsApp be turned off safely?** Yes, at two levels:
- **App:** `WHATSAPP_REMINDERS_ENABLED=false`, now in the build.
- **Server:** `WHATSAPP_SENDING_ENABLED=false`, which needs your approval to set on Render.

Existing reminders with a number still send while the server switch is on. While the webhooks are off, a recipient's STOP can't reach Memo. **Recommendation:** either turn the MSG91 webhooks on and test STOP, or set `WHATSAPP_SENDING_ENABLED=false` on both services until you do.

**9. Target audience (OWNER APPROVAL REQUIRED).** Melo (a cartoon "M"), the animated 3D welcome story with a family cast, and bright badges could be read as appealing to children, although the content is a productivity tool.
- **A. 18+ only (recommended).**
  - Answer "Could unintentionally appeal to children": **No**, with the explanation "a productivity and reminder app for adults; the mascot is a brand character, and there are no games, characters or content aimed at children".
  - Avoids Families policy and teen safeguards around public profiles. Change the terms' age section to 18+.
- **B. 13+ (matches the current terms).**
  - Same "No" answer.
  - Public profiles of 13–17-year-olds are visible to adults who know their ID. Consider keeping teen profiles private, which needs a birth-year question (not built).
- **C. Including under 13.** Not recommended: it brings in the Families policy, certified ad and SDK rules, and parental consent, and public profiles and photos would have to go.

**10. Store graphics:**
- **Icon** `icon-512x512.png`: 512×512, 32-bit PNG, fully opaque, full-bleed (Play applies the rounded mask), 99 KB (limit 1 MB), logo centred within the safe area.
- **Feature graphic** `feature-1024x500.png`: 1024×500, 24-bit PNG with no alpha, 53 KB, key content centred, no price or ranking text.
- Both **PASS**.

**11. Foreground services and sensitive permissions (final merged manifest):**
- **Foreground services:** none declared after the removal above. WorkManager's `SystemForegroundService` is present but disabled by default and never used.
- **Sensitive permissions:**
  - `USE_FULL_SCREEN_INTENT`: Play declaration "Alarm" (text in PLAY_STORE.md).
  - `SCHEDULE_EXACT_ALARM`: user-granted, no declaration. `USE_EXACT_ALARM` isn't used.
  - `RECORD_AUDIO`: asked at runtime, only for Vault voice notes.
  - `ACCESS_COARSE_LOCATION`: optional, runtime, for weather. No background location.
  - `POST_NOTIFICATIONS`: runtime.
  - `ACCESS_NOTIFICATION_POLICY`: a normal permission, never requested from the user.
- **No:** SMS, call log, contacts, storage, background location, accessibility, `QUERY_ALL_PACKAGES` or `REQUEST_INSTALL_PACKAGES`.
- **Exported components:** the launcher activity; the notification library's tap activity and exact-alarm-change receiver; and permission-protected system components (job scheduler, Google sign-in revocation, profile installer, WorkManager diagnostics).

**Tests after this pass:**
- Backend: **187 passed**; `ruff check app tests` clean.
- App: Jest **33/33**, `tsc` and ESLint clean.
- The AAB was rebuilt and checked (§0.9).
- Nothing was run on a real device.

### 0.8 Production deployment checklist (needs your approval to start)

Do these in order. Stop at any failed check.

**A. Before deploying**
1. **Backup.** Supabase free plan has no downloadable backups. From your computer, make a dump with the Session pooler connection string:
   `pg_dump --no-owner --format=custom "<session-pooler-url>" -f memo-$(date +%F).dump`
   Store it privately, and check it isn't empty: `pg_restore --list memo-*.dump | head`.
2. **Back up the secrets.** Copy `VAULT_ENCRYPTION_KEYS` and `JWT_SECRET` from Render into your password manager (losing the Vault keys loses every Vault note).
3. **Render environment, both services** (`tasks-wvlv`, `tasks-singapore`). Look only; change nothing without approval. The values must be identical on both:
   - `JWT_SECRET`: 32+ random characters, not the old default.
   - `VAULT_ENCRYPTION_KEYS`: set.
   - An email provider: `BREVO_API_KEY`, `RESEND_API_KEY`, or `SMTP_USER` + `SMTP_PASSWORD`.
   - `ADMIN_PASSWORD`: if `ADMIN_EMAIL` is set, 12+ characters and not `Admin@123`.
   - Database settings: `HOST`, `DB_PORT`, `DATABASE`, `USER`, `PASSWORD`.
   - `SMTP_DEBUG`: absent or false. `APP_ENV`: absent or `production`. `EXPOSE_API_DOCS`: absent.
   - **Add `WHATSAPP_SENDING_ENABLED=false`** on both services (approval needed; steps in PLAY_STORE.md §6 step 4).

   If any of these is missing, the new version refuses to start, before migrating, and Render keeps the old one running.
4. **Ownership check** for the RLS migration, read-only, in the Supabase SQL editor:
   `select tablename, tableowner from pg_tables where schemaname='public' and tableowner <> '<the USER value>';`
   It should return no rows. If it returns rows, the migration will stop safely. Send me the table names.

**B. Deploy**
5. Merge `man` into `main` by pull request. Both services deploy. Each runs `alembic upgrade head` first: `b7e1c3d9f4a2` (RLS lock-down), then `c8f2d4a6e1b9` (reports and blocks). An advisory lock makes the second service wait, then find nothing to do.
6. Watch both deploy logs for:
   - `Running upgrade a1d5c9e3f7b2 -> b7e1c3d9f4a2` and `-> c8f2d4a6e1b9` (on one service);
   - then the server starting;
   - no "Unsafe production configuration", and no "still uses an old default password".

**C. Verify**
7. `curl -s https://tasks-wvlv.onrender.com/health/ready` and the same for `tasks-singapore`: both ready.
8. `/docs` and `/openapi.json` return 404 on both.
9. In Supabase SQL (read-only):
   - `select count(*) filter (where not rowsecurity) from pg_tables where schemaname='public';` returns **0**;
   - `select count(*) from information_schema.role_table_grants where grantee in ('anon','authenticated') and table_schema='public';` returns **0**.
10. Turn off the Supabase Data API (approval needed). Then `curl -s "https://<project>.supabase.co/rest/v1/users?select=id&limit=1" -H "apikey: <anon key>"` must not return rows.
11. Check the Supabase API logs for past `/rest/v1/` requests (incident checklist in §0.4).
12. In the current app:
    - sign in (on the existing installed app);
    - open Search, report and block a test profile;
    - Admin → Reports shows it;
    - set a reminder;
    - open the Vault;
    - sign out and back in.
13. Optional: `select version_num from alembic_version;` returns `c8f2d4a6e1b9`.

**D. Rollback**
- **Code:** use Render's "Rollback" to the previous deploy on each service. The old code works with the new schema: the new columns have defaults, the new tables are ignored, and RLS doesn't affect the owner role. **No database downgrade is needed.**
- **Database, only if really necessary:** `ALEMBIC_DATABASE_URL=… alembic downgrade a1d5c9e3f7b2` removes the report and block tables and the moderation columns (deleting reports and blocks), and turns RLS off. It never re-grants access to `anon`/`authenticated`.
  - Keep the Data API off whatever happens.
  - Prefer leaving the database as it is.
- **Last resort:** restore the step-1 dump into a new database.

### 0.10 Owner decisions applied (8 Dec 2026, third pass)

**Backend dependencies (pip-audit 2.10.1, in a throwaway scratch environment; not added to the project)**
- `requirements.txt` (production) and `requirements-dev.txt`: **no known vulnerabilities**. No backend package needed changing.
- The local development environment's own `pip` (24.0) had 12 advisories. I upgraded it to 26.3 locally. It isn't part of the deployment: Render installs only `requirements.txt`.

**npm (targeted build-tool fixes; no `--force`, no notification-library upgrade)**
- Added `overrides` in `MyApp/package.json`: `shell-quote` ^1.12.0, `ws` ^6.2.7 and ^7.5.14, `body-parser` ^2.4.0, `launch-editor` ^2.14.2, `joi` ^17.13.9, `qs` ^6.17.1, `fast-xml-parser` ^5.12.1, `terser` ^5.51.4, `cross-spawn` ^7.1.2. The lockfile change is limited to these packages.
- Unchanged: `react-native` 0.87.1, `react-native-notify-kit` 10.8.0, `@ant-design/react-native` 5.4.3.
- Result: 22 → **13 advisories, 0 critical** (9 moderate, 4 high). The remaining 13:
  - **ant-design's old codegen chain** (`react-native-codegen`, `jscodeshift`, `braces`, `micromatch`, `decode-uri-component`, `source-map-resolve`, `glob`, `rimraf`, `temp`): React Native 0.87 never runs this code.
  - **The notification library's iOS-only `xcode`/`uuid` config plugin:** fixing it needs the notification-library upgrade you deferred.
  - None is in the app bundle or on the server.

**Audience: adults 18+**
- **Terms:** "at least 18 years old, and an adult where you live". Accounts found to belong to someone under 18 are closed and deleted.
- **Privacy policy:** "for adults aged 18 and over", and no data is knowingly collected from anyone under 18.
- **Sign-in and sign-up notice:** "you confirm you are 18 or older". No birth date is collected (data minimisation). Google requires no age screen outside the Families programme. An explicit tick box is an option for later (not built).
- **Children's appeal, assessed honestly:**
  - Memo is a productivity app, and Melo is a letter-"M" brand mascot.
  - The welcome story is a cartoon-style 3D family scene that includes a child (Aarav). It's the part a reviewer could question.
  - Answer "No" to unintentional appeal, and keep screenshots on adult use (PLAY_STORE.md §4).
- Test: `test_memo_is_for_adults_only`.

**WhatsApp off for this release**
- **App:**
  - `WHATSAPP_REMINDERS_ENABLED=false`: no WhatsApp option on new reminders.
  - Removed the "WhatsApp consent" Settings row, the story and feature lines, and the Why Memo row.
  - The Failed-tab text is neutral.
  - Existing reminders keep their numbers (data preserved).
- **Server:**
  - Instructions to set `WHATSAPP_SENDING_ENABLED=false` on both Render services are in PLAY_STORE.md §6 step 4 (needs your approval).
  - While it's off, nothing is sent. Reminders that fall due are closed as "not requested". STOP is still recorded.
  - **New safeguard:** the worker never sends a reminder more than 30 minutes late, so nothing old goes out when sending is turned back on, even if both servers were asleep during the change.
  - Test: `test_paused_sending_never_sends_and_nothing_old_goes_out_after_resuming`.
- The implementation is kept for a later release (PROJECT.md "Built vs. in the current release").

**Data safety (final; PLAY_STORE.md §4)**
- **MSG91** receives no new data once `WHATSAPP_SENDING_ENABLED=false`, so Phone number is *collected, not shared*, and there's no Messages row.
- **Open-Meteo** (approximate location straight from the phone): *collected and shared*, not ephemeral. [MANUAL] Change it to not shared only if you're satisfied Open-Meteo acts on your behalf.
- **Service providers:** Render, Supabase, the email provider, and Google Sign-In. [MANUAL] Confirm you accept their data-processing terms.
- **Server logs and IP addresses:** security only; no row is added. [MANUAL] Check your Render plan's log retention.

**Monetization:** unchanged and off (`PLAN_PURCHASE_ENABLED`, `REWARDS_ENABLED` false; no Razorpay SDK). The code is kept.

**Final validation (8 Dec 2026)**
- **Backend:** **189 passed**; `ruff check app tests` clean.
- **App:** Jest **33/33**; `tsc` and ESLint clean.
- **Fresh signed AAB:** `MyApp/android/app/build/outputs/bundle/release/app-release.aab` (75 MB, built 11:43).
  - `jarsigner`: jar verified.
  - Upload-key certificate SHA-256 `9D:39:A1:…:9C:84:5C`, unchanged.
- **Identity and SDK levels:** package `com.memomelo.app`, versionName 2.1, versionCode 1, minSdk 24, targetSdk 36.
- **Release flags:** `allowBackup=false`, cleartext traffic off, not debuggable.
- **Permissions:** ACCESS_COARSE_LOCATION, ACCESS_NETWORK_STATE, ACCESS_NOTIFICATION_POLICY, ACCESS_WIFI_STATE, INTERNET, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, RECORD_AUDIO, SCHEDULE_EXACT_ALARM, USE_FULL_SCREEN_INTENT, VIBRATE, WAKE_LOCK, and the app's own receiver permission. No foreground service.
- **Native code:** arm64-v8a, armeabi-v7a, x86, x86_64. All 34 64-bit `.so` files are 16 KB aligned.
- **Bundle contents:** no Razorpay classes. The "18 or older" notice is in the bundle.
- **Not run on a real device.**

**Still needed before Production** (all manual, in §0.4 and §0.8):
- Deploy, with your approval.
- `WHATSAPP_SENDING_ENABLED=false` on both services.
- Supabase Data API off.
- Play Console forms, the reviewer account, screenshots.
- The Play-signing OAuth client.
- The device checks in §0.5.
- 12 testers for 14 days.

### 0.11 WhatsApp turned on for the first release (8 Dec 2026, owner decision)

This replaces the "WhatsApp off" decision in §0.7 and §0.10.
- **App:** `WHATSAPP_REMINDERS_ENABLED = true` (`MyApp/src/config/env.ts`). "Also send on WhatsApp" is back on new reminders, with the WhatsApp rows in Settings, the welcome story and "Why Memo". Buying the plan stays off; with `WHATSAPP_UNLIMITED=true` (the server default) nobody hits a limit.
- **Server:** no code change. `WHATSAPP_SENDING_ENABLED` stays as an emergency stop; it must be unset or `true` on both Render services. The 30-minute lateness cap still applies.
- **Play Console:** PLAY_STORE.md updated: description, screenshots, reviewer note, content rating, release notes, and Data safety (Phone number collected, not shared; new row Messages → Other in-app messages; MSG91 listed as a service provider).
- **Blocking before submission [MANUAL]:** MSG91 webhooks on and YES/STOP tested with a real phone (PLAY_STORE.md §6 step 5); the inbound token rotated (step 5.5, needs your approval).
- **Tests:** app typecheck, lint and 33 tests pass. A new AAB is needed, since the earlier one was built with WhatsApp off.

### 0.9 Build verification

- **AAB:** `MyApp/android/app/build/outputs/bundle/release/app-release.aab` (75 MB), rebuilt on 8 Dec in the second pass with `./gradlew bundleRelease`. It includes the WhatsApp switch (off) and the manifest cleanup.
- **Identity and SDK levels:** package `com.memomelo.app`, versionName 2.1, versionCode 1, minSdk 24, targetSdk 36.
- **Native code:** native libraries for arm64-v8a, armeabi-v7a, x86 and x86_64. All 34 64-bit `.so` files have 16 KB-aligned load segments.
- **Signing:** signed with the existing upload key, unchanged. Certificate SHA-256 `9D:39:A1:8D:A9:22:0A:55:C2:58:FE:CD:B7:FE:A3:7A:A2:CB:78:AF:73:27:5E:A4:0D:03:DB:E9:27:9C:84:5C`.
- **Merged manifest:**
  - `allowBackup=false`, `usesCleartextTraffic=false`, not debuggable.
  - Permissions (rebuilt 8 Dec, second pass): INTERNET, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, USE_FULL_SCREEN_INTENT, RECEIVE_BOOT_COMPLETED, VIBRATE, WAKE_LOCK, ACCESS_COARSE_LOCATION, RECORD_AUDIO, ACCESS_NOTIFICATION_POLICY (from the notification library), and the app's own non-exported receiver permission. No FOREGROUND_SERVICE and no foreground service.
- **Bundle contents:**
  - No Razorpay classes.
  - The JS bundle contains no Supabase or Razorpay keys, no secret names and no local addresses. It points only at the two production servers.
- **Tests:**
  - Backend: **187 passed** after the second pass. Before the moderation work, the then-full suite (176) also passed as a non-superuser owner against the locked-down database. `ruff check app tests` is clean.
  - App: **Jest 33/33**; `tsc` and ESLint clean.

---

## 1. Executive summary

Memo is a well-built app. The Android build meets Google Play's technical rules:
- target API 36
- 64-bit and 16 KB page-size compatible
- App Bundle builds
- signed upload key

Privacy basics are in place:
- account deletion in the app and on the web
- a public privacy policy
- encryption in transit
- encrypted Vault
- no ads or analytics SDKs

The app tests (29) and backend tests (141) all pass.

**It is not ready to publish yet.** Five blockers can be confirmed from here:

1. **Critical security issue:** row-level security is off on all 29 database tables, and Supabase's public API roles can read them (SEC-1).
2. **Store graphics:** the 512 × 512 icon, feature graphic and screenshots don't exist yet (PLAY-2).
3. **Reviewer access:** no reviewer account has been created; the app needs a login verified by email code (PLAY-4).
4. **WhatsApp replies:** the MSG91 webhooks are disabled, so YES/STOP doesn't work, while the store listing advertises WhatsApp reminders (OPS-1).
5. **Closed test:** Google requires 12 testers for 14 days before Production for new personal accounts (PLAY-1).

There are also four P0 items to check yourself:
- the production values of `JWT_SECRET` and `ADMIN_PASSWORD` (SEC-2, SEC-3)
- the Google sign-in client for the Play signing key (PLAY-3)
- that the Supabase Data API is not reachable (part of SEC-1)

---

## 2. Application overview

| Item | Value | Evidence |
|---|---|---|
| App name | **Memo** | `MyApp/android/app/src/main/res/values/strings.xml:2` |
| Application ID | **`com.memomelo.app`** | `MyApp/android/app/build.gradle:100` |
| Namespace | `com.myapp` | `MyApp/android/app/build.gradle:88` |
| Version | **2.1**, version code **1** | `MyApp/android/app/build.gradle:104-105` |
| Supported Android | 7.0 (API 24) and newer; targets Android 16 (API 36); compiled with API 37 | `MyApp/android/build.gradle:4-6` |
| Purpose | Reminders (optionally ringing like an alarm, optionally also on WhatsApp), plans with daily tasks, streaks and badges, and a PIN-locked private Vault | source review |
| Frontend | React Native 0.87.1 (TypeScript, New Architecture, Hermes), Redux Toolkit / RTK Query | `MyApp/package.json`, `MyApp/android/gradle.properties` |
| Backend | Python FastAPI + SQLAlchemy + Alembic, APScheduler worker, Docker | `Backend/app/main.py`, `Backend/Dockerfile` |
| Database | PostgreSQL on Supabase (free plan), via the connection pooler | `Backend/app/core/config.py:37` |
| Authentication | Email and password (Argon2 hashes) with a 6-digit email code to verify sign-up; Google Sign-In; JWT access token (30 min) plus a rotating refresh token (30 days); a separate Vault PIN unlock token | `Backend/app/core/security.py`, `Backend/app/modules/auth/`, `Backend/app/modules/vault/router.py:32` |
| Third parties | MSG91 (WhatsApp), Google Sign-In, Resend/SMTP (email), Open-Meteo (weather, called from the phone), Render (hosting), Supabase (database), Razorpay SDK (bundled, purchase switched off) | `Backend/app/integrations/`, `MyApp/package.json` |
| Architecture | Phone app → HTTPS JSON API (two identical Render servers with automatic failover in the app) → one Postgres database. Local notifications and alarms are scheduled on the phone (Notifee); the server sends WhatsApp messages from a background worker | `MyApp/src/api/servers.ts`, `Backend/app/workers/reminder_worker.py` |
| Environments | Development: local API `http://127.0.0.1:8003`, used only when `__DEV__ && USE_LOCAL_API` (currently `false`). Production: `https://tasks-wvlv.onrender.com`, then `https://tasks-singapore.onrender.com` | `MyApp/src/config/env.ts:26-33` |

**Implemented features:**
- **Accounts:** sign-up with email code, login, Google sign-in, forgot/reset password, change password, sign out, sign out everywhere, delete account (in the app and on the web).
- **Reminders:** reminders with notes and snooze, an "ring like an alarm" option (full screen), WhatsApp copies with YES/STOP consent and an auto-reply.
- **Plans and streaks:**
  - plans (with date ranges) and their tasks with daily ticks
  - streak points (with a minus for missed days), best streak, badges
  - consistency history and achievements
- **Vault:** notes, photos and voice notes; PIN; auto-lock; bin with 30-day restore.
- **Profile:** a profile with an optional public page found by User ID ("Find a friend").
- **Extras:**
  - the Melo guide and first-run tour
  - weather on Home (approximate location)
  - three home-screen widgets
  - an offline banner and cached data
- **Admin:** screens for users and payouts.
- **Present but switched off:** WhatsApp plan purchase (`PLAN_PURCHASE_ENABLED = false`) and money rewards (`REWARDS_ENABLED = false`).

---

## 3. Existing completed requirements (PASS)

| # | Requirement | Evidence |
|---|---|---|
| 1 | Target API 36 (Google's requirement for new apps since 31 Aug 2026) | `MyApp/android/build.gradle:6` |
| 2 | 64-bit native code (arm64-v8a, x86_64) | release APK: 17 libraries per 64-bit ABI |
| 3 | 16 KB page size: `zipalign -c -P 16` passes, and every `.so` LOAD segment is 16 KB-aligned (0 failures) | checked on `~/memo-release-builds/memo-2.1-vc1-release.apk` |
| 4 | Release signing comes from a git-ignored `keystore.properties` (present locally); falls back to unsigned, never to the debug key | `MyApp/android/app/build.gradle:107-137`, `.gitignore` |
| 5 | Cleartext HTTP off in release (`usesCleartextTraffic` set per build type by the RN plugin); all production URLs are HTTPS; HTTP redirects to HTTPS (301) | `AndroidManifest.xml:27`, `env.ts` |
| 6 | `android:allowBackup="false"` (tokens aren't copied into cloud backups) | `AndroidManifest.xml:25` |
| 7 | Account deletion in the app | `MyApp/src/modules/settings/screens/DeleteAccountScreen.tsx` |
| 8 | Public account deletion URL `https://tasks-wvlv.onrender.com/account/delete` | `Backend/app/modules/pages/router.py:137` |
| 9 | Public privacy policy `https://tasks-wvlv.onrender.com/privacy`, linked from Settings | `pages/router.py:55`, `SettingsScreen.tsx` |
| 10 | Data retention rules exist and run nightly (plans and tasks the day after they end; reminders after 7 days; Vault bin after 30 days; dead sessions and codes; logs after 7 days) | `Backend/app/modules/maintenance/service.py` |
| 11 | Passwords hashed with Argon2; login and code endpoints rate-limited (24 limits across 6 routers) | `Backend/app/core/security.py:4`, `Backend/app/core/rate_limit.py` |
| 12 | Every user-data route requires login; admin routes require the ADMIN role at router level; Vault requires login plus a PIN token bound to the same user | `Backend/app/modules/admin/router.py:24`, `vault/router.py:32` |
| 13 | Vault content encrypted at rest (Fernet), with a test | `Backend/app/modules/vault/crypto.py`, `tests/test_security_privacy.py:29` |
| 14 | Profiles private by default; a missing profile and a private one look identical | `tests/test_security_privacy.py:98` |
| 15 | No secrets committed (`.env`, keystore and `keystore.properties` are ignored; only the standard `debug.keystore` is tracked) | `git ls-files` scan |
| 16 | No ads, no advertising ID, no analytics or crash-reporting SDKs | `MyApp/package.json` |
| 17 | No `console.log` in app source | grep of `MyApp/src` |
| 18 | Runtime permission prompts for notifications, exact alarms, microphone and location | `MyApp/src/notifications/index.ts:153,301`, `VoiceNote.tsx:45`, `satya/weather.ts:69` |
| 19 | Sign out, sign out everywhere, automatic token refresh, offline banner, cached data | `SettingsScreen.tsx:214-215`, `api/baseApi.ts:104-112`, `components/OfflineBanner.tsx`, `api/persistCache.ts` |
| 20 | Adaptive launcher icon, round icon, display name "Memo", 1024 × 1024 icon artwork | `res/mipmap-anydpi-v26/`, `MyApp/assets/memo-app-icon-*.png` |
| 21 | Store listing text, Data safety answers and release notes drafted | `PLAY_STORE.md` |
| 22 | Paid features hidden in this build; WhatsApp unlimited; no money rewards | `MyApp/src/config/env.ts` |
| 23 | Tests: backend 141 passed, app 29 passed, TypeScript clean, ESLint clean | section 13 |

---

## 4. Missing mandatory requirements

| ID | Requirement | Status | Priority |
|---|---|---|---|
| PLAY-1 | Closed test: at least 12 testers opted in for 14 days in a row (personal accounts created after 13 Nov 2023) | MANUAL | P0 |
| PLAY-2 | Store graphics: 512 × 512 icon, 1024 × 500 feature graphic, 2–8 phone screenshots | FAIL | P0 |
| PLAY-3 | Android OAuth client in Google Cloud for the **Play App Signing** SHA-1 (or Google sign-in fails for Play installs) | MANUAL | P0 |
| PLAY-4 | Reviewer login (App access) | FAIL | P0 |
| PLAY-5 | Full-screen intent declaration in Play Console (Alarm) | MANUAL | P1 |
| PLAY-7 | Data safety form, content rating, target audience, ads, app access forms completed in Play Console | MANUAL | P0 |

---

## 5. Google Play compliance blockers

**PLAY-1 · Closed testing requirement** – MANUAL · P0
- **Issue:** new personal developer accounts must run a closed test with at least 12 testers opted in continuously for 14 days before applying for Production.
- **Evidence:** [Play Console Help – testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465).
- **File:** none.
- **Code change:** No.
- **Fix:** create a Closed testing track, add 12+ Google accounts, share the opt-in link, keep everyone opted in for 14 days, then apply for Production.
- **Acceptance:** Play Console shows the "Apply for production" option.

**PLAY-2 · Store graphics missing** – FAIL · P0
- **Issue:** no Play icon, feature graphic or screenshots.
- **Evidence:** none found in the repo. Source artwork exists: `MyApp/assets/memo-app-icon-dark.png` (1024 × 1024) and `memo-logo-dark-v2.png` (1800 × 800).
- **Code change:** No.
- **Fix:** export a 512 × 512 PNG from the 1024 icon; make a 1024 × 500 feature graphic; capture 4–8 phone screenshots (list in `PLAY_STORE.md` §2).
- **Acceptance:** Main store listing saves without errors.

**PLAY-3 · Google sign-in for Play-signed installs** – MANUAL · P0
- **Issue:** Play re-signs the app, and Google sign-in checks the signing certificate.
- **Evidence:** `PROJECT.md` (Google sign-in section); `@react-native-google-signin/google-signin`.
- **Code change:** No.
- **Fix:** after the first upload, copy the App signing key SHA-1 (Play Console → Test and release → App integrity), then create an Android OAuth client for `com.memomelo.app` with it.
- **Acceptance:** "Sign in with Google" works in an install from the internal testing track.

**PLAY-4 · Reviewer access** – FAIL · P0
- **Issue:** everything is behind login; sign-up needs a 6-digit email code; the Vault needs a PIN; WhatsApp needs the receiving number to reply YES.
- **Evidence:** `Backend/app/modules/auth/router.py` (verify-email), `vault/router.py`.
- **Code change:** No.
- **Fix:** see section 11.
- **Acceptance:** a fresh install signs in with the reviewer credentials, with no code needed.

**PLAY-5 · Full-screen intent** – WARNING · P1
- **Issue:** `USE_FULL_SCREEN_INTENT` needs a Play Console declaration. On Android 14+ it's granted by default only to approved alarm or calling apps. The app never checks `canUseFullScreenIntent()`, so if access is denied, alarms silently become normal notifications.
- **Evidence:** `AndroidManifest.xml` (permission); no `canUseFullScreenIntent` in `MyApp/src`. [Play Help](https://support.google.com/googleplay/android-developer/answer/13392821), [AOSP FSI limits](https://source.android.com/docs/core/permissions/fsi-limits).
- **Code change:** Yes (small).
- **Fix:** declare "Alarm" in Play Console. In the app, when "Ring like an alarm" is turned on and access is denied, explain it and open the full-screen-intent settings screen (Notifee or a small native call).
- **Acceptance:** on Android 14+, with access denied, the user is told and can grant it.

**PLAY-6 · User-visible profiles (UGC)** – WARNING / MANUAL · P1
- **Issue:** users can make a public profile (display name, photo, streaks) that others open by User ID. Google's User Generated Content policy expects a way to report objectionable content and users.
- **Evidence:** `Backend/app/modules/users/models.py:54,59` (`is_public_profile`, `show_photo`); `MyApp/src/modules/discover/screens/DiscoverScreen.tsx`.
- **Code change:** Yes, if kept.
- **Fix:** either add "Report this profile" (email or an admin list) with a block option, or limit public profiles to name and streaks without photos. Profiles are off by default and can't be browsed, so the risk is low. Decide before launch.
- **Acceptance:** a profile can be reported, or photos aren't shown publicly.

**PLAY-8 · Dormant Razorpay SDK in a Play build** – WARNING · P1
- **Issue:** `react-native-razorpay` ships in the bundle although purchase is off. Selling digital features in a Play app must use Play Billing; dormant third-party payment code can attract policy questions.
- **Evidence:** `MyApp/package.json` (`react-native-razorpay`); `MyApp/src/modules/subscriptions/checkout.ts`; `PLAN_PURCHASE_ENABLED = false` at `MyApp/src/config/env.ts:43`.
- **Code change:** Yes (optional).
- **Fix:** remove the SDK from the Play build, or keep it with purchase off and be ready to explain.
- **Acceptance:** no third-party payment SDK in the AAB, or a documented decision.

---

## 6. Security issues

**SEC-1 · Database readable through Supabase's public API roles** – FAIL · **P0 (critical)**
- **Issue:** row-level security (RLS) is **off on all 29 tables** in the `public` schema, and the Supabase roles `anon` and `authenticated` hold **58 SELECT grants** on them.
- **Risk:** if the project's Data API (PostgREST) is enabled, which is Supabase's default, anyone with the project URL and the publishable anon key can read every table directly, skipping the backend. That includes:
  - users and password hashes
  - refresh-session hashes
  - Vault ciphertext
  - WhatsApp numbers
  - codes
- **Evidence:** read-only query of `pg_tables.rowsecurity` and `information_schema.role_table_grants` on the production database (7 Dec 2026).
- **File:** new Alembic migration in `Backend/alembic/versions/`.
- **Code change:** Yes.
- **Fix:**
  - A migration that runs `ALTER TABLE … ENABLE ROW LEVEL SECURITY` on every public table with no policies, and `REVOKE ALL ON ALL TABLES/SEQUENCES IN SCHEMA public FROM anon, authenticated` (plus default privileges).
  - In Supabase → Settings → API, turn off the Data API, or remove `public` from the exposed schemas.
  - The backend connects as the table owner, so it is unaffected (`FORCE` is not used).
- **Acceptance:**
  - `rowsecurity = true` for every public table
  - 0 grants to `anon`/`authenticated`
  - `GET https://<project>.supabase.co/rest/v1/users` with the anon key returns an error or an empty result
  - backend tests pass

**SEC-2 · Default JWT signing secret fallback** – MANUAL · P0
- **Issue:** if `JWT_SECRET` isn't set, the server signs tokens with a public default string, and anyone could forge a login.
- **Evidence:** `Backend/app/core/config.py:45`.
- **Verification:** production could not be checked (the probe was blocked, as it should be).
- **Code change:** Yes (recommended).
- **Fix:**
  - **Now:** confirm in Render (both services) that `JWT_SECRET` is a long random value.
  - **Code:** refuse to start when the secret is missing or equals the default (outside tests).
- **Acceptance:** the server fails fast without a real secret; Render shows a set value.

**SEC-3 · Default admin account password** – MANUAL · P0
- **Issue:** on first start the server creates an admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`, defaulting to `admin@rememberly.app` / `Admin@123`.
- **Evidence:** `Backend/app/core/config.py:86-88`, `Backend/app/modules/auth/service.py:430-437`.
- **Code change:** Yes (recommended).
- **Fix:**
  - Confirm `ADMIN_PASSWORD` is set to a strong value on Render.
  - Change the admin's password in the app if it was ever the default.
  - In code, skip seeding when `ADMIN_PASSWORD` is unset.
- **Acceptance:** logging in with the default credentials fails.

**SEC-4 · WhatsApp webhook secret exposed** – MANUAL · P1
- **Issue:** the MSG91 inbound token is part of the webhook URL (`?token=`). It appeared in shared screenshots, and URLs land in hosting access logs.
- **Evidence:** `Backend/app/modules/whatsapp/router.py:62-70`.
- **Code change:** No (rotation); optional to prefer the header.
- **Fix:** generate a new `MSG91_INBOUND_SECRET`, set it on both Render services, and update both MSG91 webhooks. Optionally send it as the `x-memo-token` header instead of in the URL (already supported).
- **Acceptance:** the old token is refused (logged as "wrong token"); the new one is accepted.

**SEC-5 · API documentation public in production** – WARNING · P2
- **Issue:** `/docs` and `/openapi.json` return 200 on production and list every endpoint.
- **Evidence:** `curl` on 7 Dec 2026; `Backend/app/main.py:31` (no `docs_url=None`).
- **Code change:** Yes.
- **Fix:** disable them unless an env flag is set.
- **Acceptance:** both return 404 in production.

**SEC-6 · Tokens in plain AsyncStorage** – WARNING · P2
- **Issue:** access and refresh tokens are stored in AsyncStorage, inside the app's private storage but not encrypted by the Android Keystore.
- **Evidence:** `MyApp/src/utils/storage.ts:6-20`.
- **Code change:** Yes.
- **Fix:** move tokens to Keystore-backed storage (for example `react-native-keychain`). This needs approval to add a dependency. Backups are already off.
- **Acceptance:** tokens no longer appear in AsyncStorage.

**SEC-7 · Email codes may be printed instead of sent** – MANUAL · P1
- **Issue:** `SMTP_DEBUG` defaults to `true`. If no email provider is configured, codes are written to server logs instead of failing.
- **Evidence:** `Backend/app/core/config.py:79`, `Backend/app/integrations/email.py:120`.
- **Code change:** Optional (default to false).
- **Fix:** confirm `SMTP_DEBUG=false` and a provider (Resend or SMTP) are set on Render.
- **Acceptance:** a sign-up code arrives by email and isn't in the logs.

**SEC-8 · Dependency advisories** – WARNING · P2
- **Issue:** `npm audit --omit=dev` reports 22 advisories (2 critical, 8 high, 12 moderate). They are in build-time tooling pulled in by the React Native CLI and codegen (`cross-spawn`, `launch-editor`, `body-parser`, `braces`, `micromatch`, `fast-xml-parser`…), which doesn't ship in the app bundle.
- **Not checked:** backend packages (`pip-audit` isn't installed).
- **Evidence:** `npm audit` output; `MyApp/package.json`; `Backend/requirements.txt`.
- **Code change:** Yes (dependency updates, after approval).
- **Fix:** update the RN CLI tooling and `@ant-design/react-native` when convenient; run `pip-audit` on the backend.
- **Acceptance:** no high or critical advisories in shipped runtime packages.

**PASS checks:**
- no hardcoded secrets
- HTTPS everywhere in production
- no logging of tokens
- exported components limited to the launcher activity
- admin and Vault authorization
- user data scoped per user (tests for ownership: `test_reminder_track_must_belong_to_the_user`, `test_vault_token_is_bound_to_its_user`, `test_users_cannot_touch_each_others_tracks`)

---

## 7. Functional issues

| ID | Finding | Status | Priority | Evidence | Fix | Code change |
|---|---|---|---|---|---|---|
| OPS-1 | **WhatsApp YES/STOP and auto-replies don't work in production:** both MSG91 webhooks are *Disabled*; 0 inbound calls since 4 Dec | FAIL | P0 | MSG91 Webhook screen; `whatsapp_inbound_log` empty | Enable both webhooks in MSG91 (Webhook → open → Status on → Update) | No |
| FUNC-1 | Full-screen alarm access isn't checked (see PLAY-5) | WARNING | P1 | `MyApp/src/notifications/index.ts` | Check and prompt | Yes |
| FUNC-2 | Dark mode: the app uses its own fixed theme and ignores the system setting | N/A | P3 | no `useColorScheme` in `MyApp/src` | Optional | Yes |
| FUNC-3 | APKPure installs (signed with the upload key) can't update from Play (signed by Google) | WARNING | P2 | signing setup | Tell those users to uninstall first | No |
| FUNC-4 | Unverified on real devices: Android 7–16 range, tablets, small screens, release behaviour of alarms after reboot | MANUAL | P1 | — | Run the checklist in section 13 | No |

**Reviewed and acceptable:**
- **Present:** registration, login, forgot password, logout, account deletion, session refresh, loading/empty/error states (`SkeletonList`, `EmptyState`, `ErrorState`), offline banner, Android back handling (`BackHandler` used in 2 places plus React Navigation defaults).
- **Not found:** placeholder or mock data in the shipped UI.
- **Clearly gated:** "coming soon" text exists only behind the purchase flag.

---

## 8. Recommended improvements

| ID | Improvement | Priority | Code change |
|---|---|---|---|
| IMP-1 | Turn on R8 (`enableProguardInReleaseBuilds = true`, `MyApp/android/app/build.gradle:60`) for a smaller, harder-to-reverse app (test thoroughly; add keep rules if needed) | P2 | Yes |
| IMP-2 | Add Terms of Use (a `/terms` page next to `/privacy`) and link it on sign-up | P2 | Yes |
| IMP-3 | Database backups: the Supabase free plan has no downloadable backups. Run a scheduled `pg_dump` to private storage, and back up `VAULT_ENCRYPTION_KEYS` outside the database (losing them loses every Vault note) | P1 | No (ops) |
| IMP-4 | Fix the 5 style-only lint findings (`ruff --fix`) | P3 | Yes |
| IMP-5 | Make the backend fail fast on missing critical settings (`JWT_SECRET`, `VAULT_ENCRYPTION_KEYS`, email provider) | P1 | Yes |
| IMP-6 | Add an uptime monitor (e.g. UptimeRobot) on `/health/ready` | P2 | No |

---

## 9. Existing assets and missing assets

| Asset | Status | Path |
|---|---|---|
| Launcher icon (all densities) | PASS | `MyApp/android/app/src/main/res/mipmap-*/ic_launcher*.png` |
| Adaptive icon | PASS | `res/mipmap-anydpi-v26/ic_launcher.xml`, `ic_launcher_round.xml` |
| Splash screen | PASS (Android 12+ system splash with the icon; in-app intro) | no custom `windowSplashScreen` theme |
| Display name | PASS: "Memo" | `res/values/strings.xml:2` |
| Logo artwork | PASS | `MyApp/assets/memo-logo-*-v2.png` (1800 × 800), `MyApp/assets/memo-app-icon-*.png` (1024 × 1024) |
| Play 512 × 512 icon | FAIL (make from the 1024 icon) | — |
| Feature graphic 1024 × 500 | FAIL | — |
| Phone screenshots | FAIL | — |
| Store descriptions, release notes | PASS | `PLAY_STORE.md` |
| Privacy policy | PASS | `https://tasks-wvlv.onrender.com/privacy` |
| Terms and conditions | FAIL (optional for Play) | — |
| Support contact | PASS (Gmail via `SUPPORT_EMAIL`, shown on the privacy page) | Render env |

---

## 10. Preliminary Data Safety answers

Based on the code. "Shared" is **No** throughout: MSG91, Render, Supabase, Open-Meteo, Google and the email provider act as service providers for Memo, which Google doesn't count as sharing.

| Data type | Collected | Required? | Purpose | Ephemeral | Deletable | Source |
|---|---|---|---|---|---|---|
| Name | Yes | Required | App functionality, account management | No | Yes | `auth/models.py` (`display_name`) |
| Email address | Yes | Required | Account management | No | Yes | `auth/models.py` |
| User IDs | Yes | Required | App functionality | No | Yes | `users.public_id` |
| Phone number | Yes | Optional | WhatsApp reminders | No | Yes (with the reminder or account); YES/STOP kept anonymously | `reminders`, `whatsapp_contacts` |
| Approximate location | Yes (sent from the phone to Open-Meteo, rounded) | Optional | Weather on Home | **Yes** | N/A (not stored) | `MyApp/src/modules/satya/weather.ts` |
| Photos | Yes | Optional | Profile photo, Vault photos | No | Yes | `users.photo`, `vault_images` |
| Voice recordings | Yes | Optional | Vault voice notes | No | Yes | `vault_entries.audio` |
| Other user-generated content | Yes | Required | Plans, tasks, reminders, notes | No | Yes | `tracks`, `actions`, `reminders`, `vault_entries` |
| Financial info / purchase history | **No** (purchase off, rewards paused) | — | — | — | — | `PLAN_PURCHASE_ENABLED=false`, `REWARDS_ENABLED=false` |
| Device or other IDs | No | — | — | — | — | — |
| Crash logs, diagnostics, analytics | No | — | — | — | — | no SDKs |
| Contacts, calendar, files, messages, health, web history | No | — | — | — | — | — |

Security answers:
- encrypted in transit: **Yes**
- deletion request: **Yes**
- account creation: **username/password and Google**

**MANUAL:**
- **IP addresses:** server request logs contain IP addresses. Google generally doesn't require declaring IPs collected only for security and operations, but read the current guidance.
- **Google Sign-In SDK:** check the Google Sign-In SDK's own data disclosure.

---

## 11. Android permission audit

Checked against the **release** merged manifest (`MyApp/android/app/build/intermediates/merged_manifest/release/`, 7 Dec 2026).

| Permission | Source | Feature | Necessary | Runtime handling | Play declaration | Removable |
|---|---|---|---|---|---|---|
| INTERNET | app | API | Yes | n/a | No | No |
| POST_NOTIFICATIONS | app | Reminders | Yes | Yes (`notifee.requestPermission`) | No | No |
| SCHEDULE_EXACT_ALARM | app | On-time reminders | Yes | Yes (settings prompt, `hasExactAlarmPermission`) | No (only `USE_EXACT_ALARM` needs one) | No |
| USE_FULL_SCREEN_INTENT | app | Alarm-style reminders | Yes | **No check** (FUNC-1) | **Yes (Alarm)** | No |
| RECEIVE_BOOT_COMPLETED | app | Re-schedule after reboot | Yes | n/a | No | No |
| VIBRATE, WAKE_LOCK | app / Notifee | Alarms | Yes | n/a | No | No |
| RECORD_AUDIO | app | Vault voice notes | Yes | Yes (`VoiceNote.tsx:45`) | No | No |
| ACCESS_COARSE_LOCATION | app | Weather (optional) | Optional feature | Yes (`weather.ts:69`) | No (foreground only) | Only if weather is dropped |
| ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE | NetInfo | Offline banner | Yes | n/a | No | No |
| FOREGROUND_SERVICE | Notifee, WorkManager | Library services; **the app never starts a foreground service** (no `asForegroundService` in `MyApp/src`) | No | n/a | No (no `FOREGROUND_SERVICE_*` type permissions, so Play's foreground-service form doesn't apply) | Yes: optionally remove with `tools:node="remove"` (P3, WARNING) |
| NFC, READ_BASIC_PHONE_STATE | Razorpay SDK | — | No | — | — | **Already removed** (`tools:node="remove"`, `AndroidManifest.xml:17-18`) |
| SYSTEM_ALERT_WINDOW | React Native dev tools | Debug only | Not in release | — | — | Debug only |

---

## 12. Backend readiness

| Item | Status | Notes |
|---|---|---|
| Deployment | PASS | Docker on Render; two services (`tasks-wvlv` primary, `tasks-singapore` second account); app fails over automatically |
| HTTPS | PASS | Render TLS; HTTP → 301 HTTPS |
| Availability | PASS / WARNING | The server pings itself every 10 minutes (free plan sleep). Free plan: 750 instance hours per account per month (one always-on service fits) |
| Database config | PASS | Pooled connections; Alembic migrations with an advisory lock |
| AuthN / AuthZ | PASS, except SEC-2 and SEC-3 (MANUAL) | |
| Database access rules | **FAIL** | SEC-1 |
| Validation and errors | PASS | Pydantic models; consistent `{error:{code,message}}` replies |
| Rate limiting | PASS | Login, codes, Vault PIN, WhatsApp asks, payouts |
| Account deletion API | PASS | `POST /api/v1/auth/delete-account/request` and `/confirm`; hashed 6-digit code, 15 minutes, 5 attempts; the last admin is protected |
| Data deletion behaviour | PASS | Cascades; nightly cleanup; YES/STOP kept without a name so a STOP is respected |
| Env var management | WARNING | Secrets live in Render env vars (good), but some have unsafe fallbacks (SEC-2, SEC-3, SEC-7) |
| Backups and recovery | **MANUAL / WARNING** | Supabase free has no downloadable backups (IMP-3) |
| WhatsApp inbound | **FAIL** | OPS-1 |
| Can't be verified from the repo | MANUAL | Render env values, Supabase Data API setting, MSG91 webhook state, email provider settings, Google Cloud OAuth clients |

---

## 13. Testing checklist

**Automated results (7 Dec 2026):**
- backend `pytest`: **141 passed**
- app `jest`: **29 passed**
- `tsc --noEmit`: clean
- `eslint src __tests__`: clean
- `ruff`: 5 style-only findings
- `npm audit`: see SEC-8

**Coverage gaps:**
- the app has only 5 test files: no tests for auth screens, the reminder editor, Vault screens or notifications scheduling
- the backend has no test for the Google sign-in token check against Google

**Manual checklist (release build, real phones):**
1. **Fresh install:**
   - install the AAB from internal testing and check the permissions prompts appear only when needed
   - the first-run tour shows once
2. **Authentication:**
   - sign up and receive the email code
   - wrong code → error
   - login, wrong password → error, rate limit after many tries
   - forgot password
   - Google sign-in (Play-signed build)
   - sign out, sign out everywhere
3. **Reminders:**
   - create, edit, snooze, complete, delete
   - "Ring like an alarm" on a locked phone
   - after a phone restart
   - with exact alarms denied
   - with notifications denied
4. **WhatsApp (after OPS-1):**
   - ask a number → YES turns green → reminder arrives on WhatsApp
   - STOP turns red
   - any other text gets the auto-reply
5. **Plans and streaks:**
   - create a plan with tasks and tick them
   - next day the streak goes up; a missed day goes down
   - the plan disappears the day after it ends; the streak stays
6. **Vault:**
   - set a PIN, wrong PIN lockout
   - note with photo and voice note (record 3+ minutes, save, play)
   - delete → bin → restore → auto-delete after 30 days
7. **Permission denial:** deny location (weather hidden, nothing breaks), deny the microphone (clear message).
8. **Network:** airplane mode (offline banner, cached data); kill the primary server (app uses the other).
9. **Account deletion:** in the app and on the web; data is gone and login fails afterwards.
10. **Devices:** Android 7, 10, 13, 14 and 16; a small phone, a large phone and a tablet; font size at largest.
11. **Performance:** cold start time, scrolling long lists, memory after 10 minutes of use.
12. **Stability:** check Play Console → Android vitals (crashes and ANRs) during the closed test.

---

## 14. Release build readiness

| Item | Status | Notes |
|---|---|---|
| Gradle / AGP / Kotlin | PASS | Gradle 9.4.1, AGP 9.2.1, Kotlin 2.2.10, NDK 27.1, build tools 37.0.0 |
| Java/Kotlin compatibility | PASS | Builds with the project's JDK (deprecation warnings only: `android.builtInKotlin`, `android.newDsl`, legacy variant API, to fix before AGP 10) |
| Release signing | PASS | `keystore.properties` present locally (values not shown); `MyApp/android/app/build.gradle:107-137` |
| Upload keystore | PASS | Present locally, git-ignored. **Back it up offline** – losing it means asking Google for an upload key reset |
| Play App Signing | READY | Use Play App Signing on the first upload (PLAY-3 follows) |
| ABIs | PASS | armeabi-v7a, arm64-v8a, x86, x86_64 (`gradle.properties`) |
| 16 KB page size | PASS | §3 #3 |
| Minify / R8 | WARNING | Off (IMP-1) |
| Debug vs release | PASS | Dev server and local API only in `__DEV__`; cleartext only in debug |
| AAB build | PASS | `./gradlew bundleRelease` succeeded on 7 Dec 2026 (7 min 12 s) → `MyApp/android/app/build/outputs/bundle/release/app-release.aab`, 75.5 MB for all four ABIs. Play delivers only one ABI per phone, so downloads are much smaller |
| Release merged manifest | PASS | 12 permissions, listed in §11. No `SYSTEM_ALERT_WINDOW`; NFC and READ_BASIC_PHONE_STATE are gone. Only exported components: the launcher activity and library services guarded by system permissions (`BIND_JOB_SERVICE`, Google sign-in revocation) |

---

## 15. Exact files requiring changes (after approval)

| File | Change | For |
|---|---|---|
| `Backend/alembic/versions/<new>_enable_rls.py` | Enable RLS on all public tables, revoke `anon`/`authenticated` | SEC-1 |
| `Backend/app/core/config.py` (lines 45, 79, 86-88) | Fail fast on default `JWT_SECRET`; `SMTP_DEBUG` default false; no default admin password | SEC-2, SEC-3, SEC-7 |
| `Backend/app/modules/auth/service.py` (~430) | Skip admin seeding without `ADMIN_PASSWORD` | SEC-3 |
| `Backend/app/main.py` (~31) | Hide `/docs` and `/openapi.json` in production | SEC-5 |
| `MyApp/src/notifications/index.ts`, `MyApp/src/modules/reminders/screens/ReminderEditorScreen.tsx` | Check and prompt for full-screen alarm access | PLAY-5 / FUNC-1 |
| `MyApp/src/modules/discover/…`, `Backend/app/modules/users/…` | Report profile (or no public photos) | PLAY-6 |
| `MyApp/package.json`, `MyApp/src/modules/subscriptions/checkout.ts` | Optional: remove the Razorpay SDK from the Play build | PLAY-8 |
| `MyApp/src/utils/storage.ts` | Optional: Keystore-backed token storage (new dependency) | SEC-6 |
| `MyApp/android/app/build.gradle:60` | Optional: enable R8 | IMP-1 |

---

## 16. Prioritized implementation plan

**P0 – before the first upload:**
1. **SEC-1:** RLS migration and turn off the Supabase Data API; verify with the anon key.
2. **SEC-2 and SEC-3:** check `JWT_SECRET` and `ADMIN_PASSWORD` on both Render services (and add the code guards).
3. **OPS-1:** enable both MSG91 webhooks and confirm YES/STOP works.
4. **PLAY-2:** make the icon, feature graphic and screenshots.
5. **PLAY-4:** create the reviewer account.
6. Build the AAB, upload to Internal testing, then do **PLAY-3** (Google sign-in client for the Play signing SHA-1).
7. **PLAY-7:** fill in the App content forms (`PLAY_STORE.md`).
8. **PLAY-1:** start the closed test with 12+ testers (14 days).

**P1 – during the closed test:**
- SEC-4: rotate the webhook token
- SEC-7: check `SMTP_DEBUG`
- PLAY-5 / FUNC-1: full-screen alarm check
- PLAY-6: decide on UGC reporting
- PLAY-8: decide on the Razorpay SDK
- IMP-3: backups
- IMP-5: fail-fast settings
- FUNC-4: the device checklist

**P2 / P3 – after launch:**
- SEC-5, SEC-6, SEC-8
- IMP-1, IMP-2, IMP-4, IMP-6
- FUNC-2, FUNC-3

---

## 17. Manual verification requirements

1. Render (both services): `JWT_SECRET`, `ADMIN_PASSWORD`, `SMTP_DEBUG=false`, email provider keys, `VAULT_ENCRYPTION_KEYS` set and backed up, `MSG91_INBOUND_SECRET` rotated.
2. Supabase: Data API off (or `public` not exposed); RLS on; database size under 400 MB; backup plan.
3. MSG91: both webhooks Enabled; the template `memo_scheduled_task_update` is Enabled.
4. Google Cloud: Android OAuth clients for the upload SHA-1 and the Play App Signing SHA-1.
5. Play Console: closed test (12 × 14 days), all App content forms, full-screen intent declaration, store graphics.
6. Real-device checklist (section 13).
7. Time-sensitive Play rules (verified 7 Dec 2026, recheck when you apply):
   - target API 36: [Play target API](https://support.google.com/googleplay/android-developer/answer/11926878)
   - 16 KB page size: [Android developers](https://developer.android.com/guide/practices/page-sizes)
   - testing requirement: [Play Help](https://support.google.com/googleplay/android-developer/answer/14151465)

---

## 18. Google Play Console field values

All values are in **`PLAY_STORE.md`**. The main ones:

| Field | Value |
|---|---|
| App name | Memo: Reminders & Streaks |
| Short description | Reminders that ring like alarms, daily plans, streaks and a private PIN vault. |
| Category | Productivity |
| Contains ads | No |
| Privacy policy | `https://tasks-wvlv.onrender.com/privacy` |
| Account deletion | `https://tasks-wvlv.onrender.com/account/delete` |
| Target audience | 13–15, 16–17, 18+ |
| Content rating | Everyone / PEGI 3 (Users interact) |
| Full-screen intent | Alarm |
| Financial features | None |
| Package / version | `com.memomelo.app` · 2.1 (1) |
