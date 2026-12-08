# Privacy policy declaration

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted.

| Question | Recommended answer | Confirmed? |
|---|---|---|
| Privacy policy URL | `https://tasks-wvlv.onrender.com/privacy` | **CONFIRMED** (live, public, HTTPS, no sign-in) |

**Explanation:** Google requires a privacy policy for every app, linked in Play Console *and* inside the app. In the app it's under Settings → Legal & support → Privacy policy, and linked under the sign-up and sign-in buttons.

**Google's rules for the page** ([User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311)): active public URL, not a PDF, not editable, names the app or developer as on the listing, covers collection, use, sharing, security and retention/deletion.

| Check | Status |
|---|---|
| Live and public | COMPLETE |
| Names the developer | **MANUAL:** set `DEVELOPER_NAME` on Render, then deploy |
| Updated text (third parties table, retention, public profile, encryption detail) | IN PROGRESS: deploy the new backend |
| Matches the Data safety answers | COMPLETE in the drafts ([data-safety.md](data-safety.md)) |

**Sources:** `Backend/app/modules/pages/policies/privacy.md`, `MyApp/src/modules/settings/screens/SettingsScreen.tsx`.
**Code changes:** done locally (new text, links in the app); deployment and an app rebuild needed.
