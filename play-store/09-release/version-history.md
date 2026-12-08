# Version history

Rule: every upload to Play needs a **higher `versionCode`** than any upload before, on any track. `versionName` is what users see.

| versionName | versionCode | Date | Track | Notes |
|---|---|---|---|---|
| 2.1 | 1 | (first Play upload: fill in) | Internal → Closed | First Play release. Legal links in Settings and on sign-up (8 Dec 2026). Purchases and rewards off; WhatsApp unlimited with YES/STOP |

Where: `MyApp/android/app/build.gradle` (`versionCode`, `versionName`) and the "Version 2.1" text in `SettingsScreen.tsx`.

Notes:
- APKPure builds used versionName 2.1, versionCode 1 too. Play and APKPure are separate stores, so this is fine, but from now on keep one shared counter so you never reuse a code.
- Record only versions actually uploaded.
