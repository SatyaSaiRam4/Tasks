# Exact alarms

Where: Play Console → **Policy and programs → App content** (layout may differ; **MANUAL VERIFICATION REQUIRED**). Nothing has been submitted.

| Question | Answer | Confirmed? |
|---|---|---|
| Does the app use `USE_EXACT_ALARM`? | **No.** Not in the release manifest | CONFIRMED |
| Does the app use `SCHEDULE_EXACT_ALARM`? | **Yes** | CONFIRMED |
| Declaration needed? | **No.** `USE_EXACT_ALARM` is the restricted one; `SCHEDULE_EXACT_ALARM` is granted by the user in system settings | CONFIRMED |

**How the app handles it:** checks `hasExactAlarmPermission` and sends the user to the system setting when it's off (`MyApp/src/notifications/index.ts`). Reminders still work without it, possibly a little late.

**Policy:** [Exact alarm permission](https://support.google.com/googleplay/android-developer/answer/9888170). If Memo is accepted as an alarm app, switching to `USE_EXACT_ALARM` would remove the settings step, but it brings a declaration and review. Not recommended for the first release.
**Code changes:** none.
