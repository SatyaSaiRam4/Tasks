# Foreground services

Where: Play Console → **Policy and programs → App content** (layout may differ; **MANUAL VERIFICATION REQUIRED**). Nothing has been submitted.

| Question | Answer | Confirmed? |
|---|---|---|
| Does the app declare foreground service types? | **No.** The release manifest has `FOREGROUND_SERVICE` (from Notifee and WorkManager) but no `FOREGROUND_SERVICE_*` type permission and no `foregroundServiceType` | CONFIRMED |
| Does the app start a foreground service? | **No.** No `asForegroundService` in `MyApp/src`; WorkManager doesn't run long foreground work for Memo | CONFIRMED |
| Foreground service declaration in Play Console | **Not applicable.** Play asks for it per declared type ([Play Help](https://support.google.com/googleplay/android-developer/answer/13392821)) | CONFIRMED. If Play Console still shows the form, answer that the app doesn't use foreground services |

**Optional clean-up (P3):** remove the unused permission with `<uses-permission android:name="android.permission.FOREGROUND_SERVICE" tools:node="remove" />` in `MyApp/android/app/src/main/AndroidManifest.xml`, then test reminders and alarms. Not done (not required).
