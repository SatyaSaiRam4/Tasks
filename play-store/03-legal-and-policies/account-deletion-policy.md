# Account Deletion Policy

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/account-deletion.md`](../../Backend/app/modules/pages/policies/account-deletion.md) |
| Public page | `https://tasks-wvlv.onrender.com/account/delete` |
| Status | **IN PROGRESS.** Written and tested locally (8 Dec 2026). **Not live until the backend is deployed** (needs your approval) |
| In the app | Settings → Account → Delete account (in-app flow); Settings → Legal & support → Contact support |

Edit the text only in the source file above: the web page is rendered from it, so the two can't drift apart. Placeholders `{{contact}}` (support email) and `{{developer}}` (developer name) are filled in by the server from `SUPPORT_EMAIL` and `DEVELOPER_NAME`.

## How deletion works (verified in code and tests)

| Step | In the app | On the web (`/account/delete`) |
|---|---|---|
| Start | Settings → Account → Delete account | Enter the account's email, press "Email me a code" |
| Identity check | 6-digit code emailed to the account address | Same |
| Code rules | Stored hashed; expires in 15 minutes; 5 wrong tries ends it; requests rate-limited | Same API: `POST /api/v1/auth/delete-account/request` and `/confirm` |
| Result | Account deleted at once, app signs out | Page confirms deletion |

Evidence: `Backend/app/modules/auth/service.py` (`delete_account`), `MyApp/src/modules/settings/screens/DeleteAccountScreen.tsx`, `Backend/tests/test_account_deletion.py` (`test_deletion_removes_every_kind_of_data_and_keeps_only_unnamed_records`).

## What is deleted

Every table linked to the user is removed through database cascades: account, profile and photo, settings, sessions and codes, plans and tasks, completions, streak records, badges, reminders (with their WhatsApp numbers), wallet points and payout requests, WhatsApp plans and usage, Vault notes, photos, voice notes and PIN.

## What is kept, and why

| Kept | Linked to the person? | Why | How long |
|---|---|---|---|
| Each WhatsApp number's YES/STOP status (`whatsapp_contacts`, `requested_by` set to empty) | No link to the deleted account; the phone number remains | So a STOP keeps being respected for that number | No automatic end (**OWNER DECISION:** consider a limit) |
| Time of the last automatic WhatsApp answer to a number (`whatsapp_auto_replies`) | Phone number only | Avoid repeat automatic answers | No automatic end (**OWNER DECISION**) |
| Payment records (`payment_orders`, user set to empty) | No | Accounting rules | No automatic end. Purchases were never offered, so production likely has none (**verify**) |
| Hosting/database provider logs and backups | Possibly | Provider operation | Provider's schedule (**MANUAL VERIFICATION REQUIRED**) |

## Google Play requirements ([Play Help](https://support.google.com/googleplay/android-developer/answer/13327111))

| Requirement | Status |
|---|---|
| In-app path to delete the account and data | **COMPLETE** |
| Web link where users can request deletion without reinstalling the app | **COMPLETE** (`/account/delete`, live today) |
| Page names the app as on the listing | **COMPLETE** ("Delete your Memo account") |
| Page explains what is deleted and what is kept, and for how long | **IN PROGRESS.** The improved text (retention, backups, lost-email route) goes live with the next deployment; the live page already lists what is deleted and kept |
| Deactivation is not presented as deletion | **COMPLETE** (deletion is real and immediate) |
| URL entered in Play Console (Data safety → Data deletion) | **MANUAL ACTION REQUIRED** |

## Edge cases

- **Lost access to the email address:** the page asks the person to contact support. Handle these by hand, and confirm ownership (for example by the User ID and details of the account) before deleting through the admin screens. **MANUAL** procedure: [../11-post-launch/user-support.md](../11-post-launch/user-support.md).
- **Google-only accounts:** the code goes to the Google email address, which works the same way.
- **Last admin:** can't be deleted (409) until another admin exists.
