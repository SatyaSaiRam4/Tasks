# App information

Status: **COMPLETE** (values verified in the source on 8 Dec 2026)

| Field | Value | Source |
|---|---|---|
| App name on the phone | Memo | `MyApp/android/app/src/main/res/values/strings.xml` |
| Play Store title | Memo: Reminders & Streaks (25 / 30 characters) | [../02-store-listing/app-title.txt](../02-store-listing/app-title.txt) |
| Package name (application ID) | `com.memomelo.app`. It can never change after the first upload | `MyApp/android/app/build.gradle` (`applicationId`) |
| Code namespace | `com.myapp` (internal only, never shown) | `MyApp/android/app/build.gradle` (`namespace`) |
| Version name | 2.1 | `MyApp/android/app/build.gradle` (`versionName`) |
| Version code | 1 | `MyApp/android/app/build.gradle` (`versionCode`) |
| App or game | App | — |
| Free or paid | Free (cannot change from free to paid later) | — |
| Ads | None | no ad SDK in `MyApp/package.json` |
| In-app purchases | None in this build (`PLAN_PURCHASE_ENABLED = false`) | `MyApp/src/config/env.ts` |
| Minimum Android | 7.0 (API 24) | `MyApp/android/build.gradle` |
| Target Android | API 36 (Android 16); compiled with API 37 | `MyApp/android/build.gradle` |
| ABIs | armeabi-v7a, arm64-v8a, x86, x86_64 | `MyApp/android/gradle.properties` |
| Default language | English. Pick en-GB or en-US (the texts use British spelling such as "organisation"; either is accepted) | owner choice |

## What the app does (one paragraph, for forms that ask)

Memo is a productivity app for reminders, plans with small daily tasks, and streaks. Reminders can ring as a full-screen alarm. Users can also keep private notes, photos and voice notes in a PIN-locked Vault. Optional extras: a WhatsApp copy of a reminder (only to numbers whose owner replied YES), local weather on the Home screen, home-screen widgets and a public profile that others can find by User ID.

## Features switched off in this build

| Feature | Switch | Status |
|---|---|---|
| Buying WhatsApp plans | `PLAN_PURCHASE_ENABLED = false` (app), purchase screens hidden | Off. The Razorpay SDK is still bundled; see [../RELEASE_BLOCKERS.md](../RELEASE_BLOCKERS.md) RB-15 |
| Streak money rewards (wallet payouts) | `REWARDS_ENABLED = false` (app and server) | Off. The server answers 409 to payout requests |
| WhatsApp message limits | `WHATSAPP_UNLIMITED = true` (server) | Unlimited, YES/STOP consent still required |
