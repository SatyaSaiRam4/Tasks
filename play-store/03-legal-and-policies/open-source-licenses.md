# Open-source licenses

| | |
|---|---|
| Notice text (single source of truth) | [`Backend/app/modules/pages/policies/licenses.md`](../../Backend/app/modules/pages/policies/licenses.md) |
| Public page | `https://tasks-wvlv.onrender.com/licenses` |
| In the app | Settings → Legal & support → Open-source licenses |
| Status | **IN PROGRESS.** Written from the installed packages on 8 Dec 2026; live after deployment |

## How the list was made

- **App:** every entry in `MyApp/package.json` → `dependencies`, with the version and `license` field read from `MyApp/node_modules/<pkg>/package.json`. All MIT, except `react-native-notify-kit` (Apache-2.0, no NOTICE file shipped). three.js r170 (MIT) is bundled inside `MyApp/assets/web/*/*.bundle.js` for Melo and the welcome story. `@react-native/new-app-screen` is a template dependency and isn't listed.
- **Fonts:** Manrope and Cormorant Garamond, SIL Open Font License 1.1. Copyright lines copied from `MyApp/assets/fonts/OFL-*.txt`.
- **Server:** `Backend/requirements.txt` with licenses from the installed package metadata (MIT, BSD-3-Clause, Apache-2.0, PSF-2.0, ISC, MPL-2.0, LGPL for psycopg2, Unlicense, MIT-0). Server software isn't distributed with the app, so listing it is a courtesy.

## Obligations

| License | Obligation | Met by |
|---|---|---|
| MIT / BSD / ISC | Keep the copyright and license notice with copies of the software | Licenses page names each component, its license, and links the license text. **Recommended:** also generate a full notices file for transitive Android libraries (see below) |
| Apache-2.0 | Provide the license; include NOTICE files if any | License linked; notify-kit ships no NOTICE file |
| SIL OFL 1.1 | Fonts may be bundled; keep copyright and license; no selling fonts on their own | Copyright lines and license link on the page |

## Not done (RECOMMENDED, P2)

Transitive dependencies (AndroidX, Kotlin, Hermes, OkHttp, Fresco, Razorpay core…) are summarised, not listed one by one. For a complete list, add Google's `oss-licenses-plugin` to the Android build, or generate one with a license tool. Both need a new build dependency, so **owner approval** first.

## Updating

When a dependency is added, removed or upgraded, update `licenses.md` in the same change.
