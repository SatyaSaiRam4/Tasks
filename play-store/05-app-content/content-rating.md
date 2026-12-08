# Content rating (IARC questionnaire)

Where: Play Console → **Policy and programs → App content** (menu names may differ slightly; **MANUAL VERIFICATION REQUIRED** for the current layout). Nothing here has been submitted. → Content ratings. The final rating is **decided by IARC** from your answers; it can't be predicted with certainty.

| Step / question | Recommended answer | Reason | Confirmed? |
|---|---|---|---|
| Email for rating contact | Your support email | — | — |
| Category | **All other app types** (utility, productivity, communication…) | Not a game, not a social network or store | PROVISIONAL |
| Violence, blood, fear, sexuality, nudity, crude humour, language | **No** to all | No such content made by Memo | CONFIRMED |
| Controlled substances, alcohol, tobacco, gambling, simulated gambling | **No** | None | CONFIRMED |
| Does the app allow users to interact or exchange content with other users? | **Yes** | Public profiles (name, photo, streaks) can be seen by other users; reminder text can be sent to other people's WhatsApp | PROVISIONAL (truthful either way; "Yes" is the safe answer) |
| Does the app share the user's current physical location with other users? | **No** | Location is only used for weather and is never sent to Memo or other users | CONFIRMED |
| Does the app allow users to purchase digital goods? | **No** | Purchases are switched off in this build | CONFIRMED for this build; **change to Yes** if purchases are ever enabled |
| Unrestricted web access / web browser | **No** | WebView shows only the app's own offline pages | CONFIRMED |
| Does the app contain content from or share content with … (any "user-generated content" follow-ups) | Answer as above: user names and photos on profiles | — | PROVISIONAL |

**Likely result (not guaranteed):** a low-age rating (for example Everyone / PEGI 3 / IARC 3+) with an interactive-elements note such as "Users Interact". **MANUAL VERIFICATION REQUIRED** once IARC returns the certificate.

**Sources:** `Backend/app/modules/users/` (public profile), `Backend/app/modules/whatsapp/`, `MyApp/src/config/env.ts`.
**Code changes:** none.
