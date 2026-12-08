# Sensitive permissions

Where: Play Console → **Policy and programs → App content** (layout may differ; **MANUAL VERIFICATION REQUIRED**). Nothing has been submitted. Checked against the **release** merged manifest (built 7 Dec 2026). Full audit: [../08-security/permissions-audit.md](../08-security/permissions-audit.md).

| Permission | Needs a Play declaration? | Answer / action | Confirmed? |
|---|---|---|---|
| `USE_FULL_SCREEN_INTENT` | **Yes** | Declare **Alarm**: [full-screen-intent.md](full-screen-intent.md) | CONFIRMED |
| `SCHEDULE_EXACT_ALARM` | No form (only `USE_EXACT_ALARM` is restricted); user grants it in settings | [exact-alarm.md](exact-alarm.md) | CONFIRMED |
| `FOREGROUND_SERVICE` (no type permissions) | No: no `FOREGROUND_SERVICE_*` type is declared | [foreground-services.md](foreground-services.md) | CONFIRMED |
| `ACCESS_COARSE_LOCATION` (foreground only) | No: background location isn't requested | Covered by Data safety | CONFIRMED |
| `RECORD_AUDIO` | No form | Runtime prompt when recording a Vault voice note | CONFIRMED |
| `POST_NOTIFICATIONS` | No form | Runtime prompt | CONFIRMED |
| `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`, `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE` | No | — | CONFIRMED |
| SMS, call log, all files, accessibility, query all packages, background location, `AD_ID` | Not requested | — | CONFIRMED |

**Policy:** [Permissions and APIs that access sensitive information](https://support.google.com/googleplay/android-developer/answer/16558241).
**Code changes:** none required for declarations. Recommended: FUNC-1 full-screen check (RB-11).
