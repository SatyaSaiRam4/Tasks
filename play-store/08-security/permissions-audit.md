# Permissions audit

Source: release merged manifest `MyApp/android/app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml` (built 7 Dec 2026 with `./gradlew bundleRelease`). Rebuild and re-check after dependency changes.

| Permission | From | Used for | Needed | Runtime request | Play declaration | Status |
|---|---|---|---|---|---|---|
| `INTERNET` | app | API, weather | Yes | — | No | PASS |
| `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE` | NetInfo | Offline banner | Yes | — | No | PASS |
| `POST_NOTIFICATIONS` | app | Reminders | Yes | Yes (`notifee.requestPermission`) | No | PASS |
| `SCHEDULE_EXACT_ALARM` | app | On-time reminders | Yes | Settings screen via `hasExactAlarmPermission` | No | PASS |
| `USE_FULL_SCREEN_INTENT` | app | "Ring like an alarm" | Yes | **No check** on Android 14+ | **Yes: Alarm** | WARNING (RB-11) |
| `RECEIVE_BOOT_COMPLETED` | app | Re-schedule after reboot | Yes | — | No | PASS |
| `VIBRATE`, `WAKE_LOCK` | app / Notifee | Alarms | Yes | — | No | PASS |
| `RECORD_AUDIO` | app | Vault voice notes | Yes | Yes, when recording (`VoiceNote.tsx`) | No | PASS |
| `ACCESS_COARSE_LOCATION` | app | Weather (optional) | Optional | Yes, when weather is enabled (`weather.ts`) | No (foreground, approximate) | PASS |
| `FOREGROUND_SERVICE` | Notifee, WorkManager | Not used by Memo | No | — | No (no FGS types) | WARNING P3: removable |
| `com.memomelo.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | AndroidX (automatic) | Internal broadcast protection | Yes | — | No | PASS |
| `NFC`, `READ_BASIC_PHONE_STATE` | Razorpay SDK | — | No | — | — | PASS: removed with `tools:node="remove"` |
| `SYSTEM_ALERT_WINDOW` | React Native dev tools | — | — | — | — | PASS: debug builds only, not in release |
| `AD_ID`, `ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`, SMS, call log, contacts, storage | — | — | — | — | — | PASS: not requested |

## Exported components (release)

| Component | Exported | Guard | Status |
|---|---|---|---|
| `MainActivity` (launcher) | Yes | Required for the launcher | PASS |
| Widget receivers | No | — | PASS |
| Notifee services/receivers | No | — | PASS |
| `androidx.work.impl.background.systemjob.SystemJobService` | Yes | `BIND_JOB_SERVICE` (system only) | PASS |
| `com.google.android.gms.auth.api.signin.RevocationBoundService` | Yes | Google Play services permission | PASS |

## Re-check commands

```bash
M=MyApp/android/app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml
grep -o 'uses-permission[^>]*android:name="[^"]*"' $M | sed 's/.*name="//;s/"//' | sort -u
grep -c 'SYSTEM_ALERT_WINDOW\|AD_ID' $M   # must be 0
```
