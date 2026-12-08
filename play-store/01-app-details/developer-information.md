# Developer information

Status: **OWNER INPUT REQUIRED**. These values come from your Play developer account and can't be found in the code.

| Field | Where it's used | Value |
|---|---|---|
| Developer name (as on the Play listing) | Play listing; privacy policy and terms (via the `DEVELOPER_NAME` setting on Render) | **OWNER INPUT.** Must match the Play Console developer name exactly |
| Developer account type | Decides the closed-testing rule | **OWNER INPUT.** A *personal* account created after 13 Nov 2023 must run a closed test with 12+ testers for 14 days ([Play Help](https://support.google.com/googleplay/android-developer/answer/14151465)) |
| Developer email (public on the listing) | Store settings → Contact details | Use the same address as `SUPPORT_EMAIL` on Render (shown on the privacy page). Not written here on purpose |
| Website | Store settings (optional) | `https://tasks-wvlv.onrender.com/support` (live after the new pages are deployed) |
| Phone | Store settings (optional) | Leave empty unless you want it public |
| Physical address | Shown publicly only for accounts that sell or monetise | Not needed while Memo is free with no purchases. **MANUAL VERIFICATION REQUIRED** in Play Console |
| Identity verification | Play Console account setup | **MANUAL.** Must be finished before publishing |

## How the developer name reaches the public pages

The privacy policy and terms say "developed and run by {{developer}}". On the server this comes from the `DEVELOPER_NAME` environment variable (added in `Backend/app/core/config.py`). Until it is set they say "Memo's developer".

**Action:** in Render, on both services (`tasks-wvlv` and `tasks-singapore`), add `DEVELOPER_NAME` = your Play developer name. This needs your approval because it changes production settings.
