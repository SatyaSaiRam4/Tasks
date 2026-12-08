# Data safety form

Where: Play Console → Policy and programs → App content → **Data safety**. Nothing has been submitted. The full evidence for each row is in [data-collection-inventory.md](data-collection-inventory.md).

Definitions used ([Play Help](https://support.google.com/googleplay/android-developer/answer/10787469)):
- **Collected:** sent off the device by the app (to Memo's servers or anyone else).
- **Shared:** sent to a third party. Not counted as sharing: transfers to **service providers** acting for Memo; transfers the **user starts and reasonably expects** (a WhatsApp reminder to a chosen number, a public profile the user turns on); legally required transfers.
- **Ephemeral:** used only in memory to serve the request, not stored.

## Step 1 – Data collection and security

| Question | Answer | Confirmed? |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes** | CONFIRMED |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (all server and third-party calls are HTTPS; cleartext is off in release) | CONFIRMED |
| Which account creation methods does your app support? | **Username and password** and **OAuth** (Sign in with Google) | CONFIRMED |
| Delete account URL | `https://tasks-wvlv.onrender.com/account/delete` | CONFIRMED |
| Can users request deletion of some data without deleting the account? | **Yes** | CONFIRMED |

## Step 2 – Data types

| Category → type | Collected | Shared | Ephemeral | Required / optional | Purposes | Confirmed? |
|---|---|---|---|---|---|---|
| Personal info → **Name** | Yes | No | No | Required | App functionality, Account management | CONFIRMED |
| Personal info → **Email address** | Yes | No | No | Required | App functionality, Account management | CONFIRMED |
| Personal info → **User IDs** | Yes | No | No | Required | App functionality, Account management | CONFIRMED (Memo User ID, Google account ID) |
| Personal info → **Phone number** | Yes | No | No | Optional | App functionality | CONFIRMED (WhatsApp reminder numbers; payout number if rewards were used before the pause) |
| Location → **Approximate location** | Yes | **Yes (recommended, conservative)** | **Yes** | Optional | App functionality | **PROVISIONAL.** Sent from the phone to Open-Meteo, a third party without a known processing agreement. "No" is defensible only if you treat Open-Meteo as your service provider. OWNER DECISION |
| Photos and videos → **Photos** | Yes | No | No | Optional | App functionality | CONFIRMED (profile photo, Vault photos) |
| Audio → **Voice or sound recordings** | Yes | No | No | Optional | App functionality | CONFIRMED (Vault voice notes) |
| App activity → **Other user-generated content** | Yes | No | No | Required | App functionality | CONFIRMED (plans, tasks, reminders, notes, streak ticks) |
| App activity → **Other actions** | Yes | No | No | Required | App functionality | PROVISIONAL (task ticks and streak history; may be covered by the row above; including it is the safer answer) |

Security practices shown on the listing come from step 1.

## Not collected

| Type | Why not | Confirmed? |
|---|---|---|
| Precise location | Only coarse location permission; rounded to ~1 km | CONFIRMED |
| Financial info (payment info, purchase history, credit info) | Purchases off; no payment data ever reached Memo | CONFIRMED for this build (Razorpay SDK dormant; see inventory) |
| Health and fitness | No such features | CONFIRMED |
| Messages (emails, SMS, other in-app messages) | Memo doesn't read the user's messages. The WhatsApp replies it receives are from recipients, about consent | PROVISIONAL (the consent replies are arguably "other in-app messages" from non-users; MANUAL review) |
| Contacts, calendar, files and docs, web history | Not accessed | CONFIRMED |
| App info and performance (crash logs, diagnostics) | No crash or analytics SDK | CONFIRMED |
| Device or other IDs | No ads ID, no device ID sent by Memo | **PROVISIONAL.** Check the Google Sign-In SDK's disclosure in the Google Play SDK Index |
| App interactions, in-app search history, installed apps | Not collected (User ID searches aren't stored) | CONFIRMED |

## IP addresses

Memo's servers log IP addresses in request logs (security and rate limiting). Google's form has no "IP address" type; per Google's guidance it only needs declaring if used to derive location or as an identifier for other purposes. Memo doesn't. **MANUAL VERIFICATION REQUIRED** against the current Help article before submitting.

## Keep this consistent

The privacy policy (`Backend/app/modules/pages/policies/privacy.md`) describes the same list. If a feature is turned on (purchases, rewards, analytics), update the inventory, this form and the policy together.
