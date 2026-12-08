# Full-screen intent

Where: Play Console → **Policy and programs → App content** (layout may differ; **MANUAL VERIFICATION REQUIRED**). Nothing has been submitted. → Full-screen intent.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Does your app use the full-screen intent permission? | **Yes** | CONFIRMED (`USE_FULL_SCREEN_INTENT` in the release manifest) |
| Core functionality | **Alarm**: setting alarms and reminders that the user chooses to ring like an alarm | PROVISIONAL (Google decides whether Memo qualifies for the default grant) |
| Description | Text below | — |

```
Memo lets users set reminders and choose "Ring like an alarm" for important ones. When such a reminder goes off, Memo shows a full-screen alarm (like a clock app's alarm) so the user sees it even when the phone is locked, and the user can stop or snooze it. Full-screen notifications are only used for reminders the user marked as alarms, never for promotions.
```

**Background ([Play Help](https://support.google.com/googleplay/android-developer/answer/13392821), [AOSP](https://source.android.com/docs/core/permissions/fsi-limits)):** on Android 14+, the permission is granted by default only to apps whose core function is alarms or calls. If Google doesn't accept Memo as an alarm app, users must allow it in Settings themselves.

**Gap (RB-11, P1):** the app never checks `NotificationManager.canUseFullScreenIntent()`. If access is off, "Ring like an alarm" reminders arrive as ordinary notifications without telling the user. Recommended: when the user turns on "Ring like an alarm", check access and, if it's off, explain and open `Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`. Files: `MyApp/src/notifications/index.ts`, `MyApp/src/modules/reminders/screens/ReminderEditorScreen.tsx` (+ a small native call or Notifee helper). **Not implemented** (needs approval).

**Video:** Google may ask for a short video of the feature: record creating a reminder with "Ring like an alarm" and it ringing on a locked screen.
