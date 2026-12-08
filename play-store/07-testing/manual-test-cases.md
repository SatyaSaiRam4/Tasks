# Manual test cases

Status: **MISSING** (written; none executed on the Play build yet). Run on the **release build from Play** (internal or closed track). Mark each **PASS / FAIL / BLOCKED** with the date and device. Never mark a case passed without running it.

Use test accounts with made-up data. Use a throwaway account for deletion tests.

## A. Authentication

| ID | Steps | Expected | Result |
|---|---|---|---|
| A1 | Create account with a new email | Code email arrives (check spam); entering it signs you in | |
| A2 | Enter a wrong code 5+ times | Error; further tries refused; a new code can be requested later | |
| A3 | Sign in with the wrong password repeatedly | "Incorrect" message; after many tries a rate-limit message | |
| A4 | Forgot password → code → new password | Old password stops working, new one works | |
| A5 | Sign in with Google (Play-installed build) | Signs in; same account on second attempt (RB-07) | |
| A6 | Google sign-in with an email that already has a verified password account | Same account is used (linked), no duplicate | |
| A7 | Sign out | Returns to sign-in; widgets cleared; offline copy cleared | |
| A8 | Sign out everywhere on phone 1 | Phone 2 is signed out at its next request | |
| A9 | Leave the app 1 h, reopen | Still signed in (token refresh) | |
| A10 | Sign-up and sign-in screens show the Terms and Privacy links; both open | Pages load | |

## B. Reminders and alarms

| ID | Steps | Expected | Result |
|---|---|---|---|
| B1 | Reminder 2 min ahead, app open | Notification on time | |
| B2 | Same with the app swiped away | Notification on time | |
| B3 | "Ring like an alarm", phone locked | Full-screen alarm with sound; stop and snooze work | |
| B4 | B3 after **rebooting** the phone (reminder set before reboot) | Still rings | |
| B5 | Snooze 10 min | Rings again ~10 min later | |
| B6 | Edit and delete a reminder | Changes take effect; deleted one doesn't ring | |
| B7 | Battery saver on (and on Xiaomi/Oppo/Vivo: default battery settings) | Note any delay | |
| B8 | Do Not Disturb on | Note behaviour (alarms may break through, notifications may not) | |
| B9 | Reminder older than 7 days disappears after the nightly clean-up | Gone next day | |

## C. Plans, tasks and streaks

| ID | Steps | Expected | Result |
|---|---|---|---|
| C1 | Create a plan with 2 tasks; tick both | Progress shows done | |
| C2 | Next day | Streak +1 for each plan finished | |
| C3 | Skip a day | −1 for each missed plan | |
| C4 | A plan whose end date was yesterday | Removed after the nightly clean-up; streak and badges stay | |

## D. Vault

| ID | Steps | Expected | Result |
|---|---|---|---|
| D1 | Set PIN; lock; unlock | Works | |
| D2 | Wrong PIN 5 times | Locked for 5 minutes | |
| D3 | Forgot PIN? → account password → new PIN | Notes still there; notice email arrives | |
| D4 | Note with photo and a 3-minute voice note | Saves, plays back | |
| D5 | Delete note → bin → restore | Restored | |
| D6 | Auto-lock after the chosen minutes in background | Asks for PIN | |

## E. Permission denial

| ID | Steps | Expected | Result |
|---|---|---|---|
| E1 | Deny notifications | App explains; reminders can't show; nothing crashes | |
| E2 | Deny "Alarms & reminders" (exact alarms) | App points to the setting; reminders may be late | |
| E3 | Android 14+: turn off full-screen notifications for Memo, then an alarm reminder | **Known gap (RB-11):** arrives as a normal notification with no explanation | |
| E4 | Deny location | No weather; everything else works | |
| E5 | Deny microphone | Clear message; voice note not recorded | |
| E6 | Photo picker cancelled | Nothing breaks | |

## F. Network failure

| ID | Steps | Expected | Result |
|---|---|---|---|
| F1 | Airplane mode | Offline banner; recent data visible; no crash | |
| F2 | Create something offline, reconnect | Clear error or retry; no silent data loss | |
| F3 | Primary server down (only testable by you) | App switches to the second server | |
| F4 | First request after the server slept | Loads within ~1 minute | |

## G. Account deletion

| ID | Steps | Expected | Result |
|---|---|---|---|
| G1 | In app: Delete account → code → confirm | Signed out; signing in again fails | |
| G2 | Web `/account/delete` → code → confirm | Same | |
| G3 | After G1/G2: a WhatsApp number that said STOP is still stopped for a new account | STOP respected | |

## H. WhatsApp consent (only after RB-04 is fixed)

| ID | Steps | Expected | Result |
|---|---|---|---|
| H1 | Add a second phone's number to a reminder | Second phone receives the YES request naming you | |
| H2 | Reply YES | Turns green in Memo; reminder later arrives on WhatsApp | |
| H3 | Reply STOP | Turns red; no more reminders | |
| H4 | Send "hello" | Automatic answer: "Only Memo reminders come from this number…" | |
| H5 | Ask the same number 4 times in a day | 4th ask refused | |

## I. Security checks

| ID | Steps | Expected | Result |
|---|---|---|---|
| I1 | Supabase REST with the anon key: `GET https://<project>.supabase.co/rest/v1/users` | Error or empty, **never rows** (RB-01) | |
| I2 | Sign in with `admin@rememberly.app` / the old default password on production | Fails (RB-03) | |
| I3 | `/docs` and `/openapi.json` on production | 404 after RB-18 (today: 200) | |
| I4 | Another user's data: change an ID in a request (with a proxy) | 404/403 (automated tests cover this) | |
| I5 | Vault API without the Vault token | 401/403 | |
| I6 | `http://` URL of the API | Redirects to HTTPS | |
| I7 | Release APK/AAB contains no `.env`, keystore or secrets: `unzip -l app-release.aab \| grep -Ei 'env|keystore|secret'` | Nothing | |

## J. Legal pages

| ID | Steps | Expected | Result |
|---|---|---|---|
| J1 | Every URL in `../03-legal-and-policies/public-policy-urls.md` | 200, readable on a phone | |
| J2 | Profile → Settings → Legal & support, each row | Opens the right page | |
| J3 | Developer name and support email on `/privacy` | Correct | |
