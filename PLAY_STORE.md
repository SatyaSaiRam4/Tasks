# Memo – Google Play listing (every field)

Copy each value into Play Console. Everything here matches the app as it is
now (8 Dec 2026): nothing is sold (plan purchase is off and the Razorpay SDK
isn't in the Play build), streak money rewards are paused, public profiles can
be reported and blocked, and reminders can also go out on WhatsApp, only to a
number whose owner replied YES (`WHATSAPP_REMINDERS_ENABLED` is true; decided
8 Dec 2026).

Marks used below: **[OWNER]** a decision only you can make · **[MANUAL]** a
step outside the code (Play Console, Render, MSG91, Supabase).

| | |
|---|---|
| Package name | `com.memomelo.app` (can never change after the first upload) |
| Version | name `2.1`, code `1` (raise the code by 1 for every new upload) |
| Privacy policy URL | `https://tasks-wvlv.onrender.com/privacy` |
| Account deletion URL | `https://tasks-wvlv.onrender.com/account/delete` |
| Support email | the Gmail address already shown on your privacy page (`SUPPORT_EMAIL` on Render) |

---

## 1. Create app (Play Console → Create app)

| Field | Value |
|---|---|
| App name | `Memo` |
| Default language | English (United Kingdom) – en-GB (or English (US), either is fine) |
| App or game | App |
| Free or paid | Free |
| Declarations | Tick both (Developer Program Policies, US export laws) |

---

## 2. Main store listing (Grow → Store presence → Main store listing)

**App name** (max 30)

```
Memo
```
(Reminders, goals and streaks are named in the short and full descriptions instead.)

**Short description** (max 80)

```
Reminders that ring like alarms, goals, streaks and a private PIN vault.
```

**Full description** (max 4000)

```
Memo helps you remember what matters, and keep going.

⏰ REMINDERS THAT REALLY RING
• Set a reminder for any time, today or months ahead
• Make it repeat every day, week, month or year: birthdays, bills, subscriptions, servicing
• Turn on "Ring like an alarm" for the important ones: it rings loudly, full screen where your phone allows it, for as long as you choose
• Add a note so you always know what it was for
• Also send it on WhatsApp, to your own number or a family member's (they reply YES once to allow it, STOP to stop)

🎯 GOALS WITH SMALL DAILY HABITS
• Set a goal with a date, like "Get fit in 30 days"
• Add small daily habits, like "Walk 20 minutes"
• Tick them off each day and see your progress

🔥 STREAKS AND BADGES
• Do a goal's habits for the day and your streak grows
• Earn badges from Bronze to Master as your best streak climbs
• See your history and how consistent you have been

🔒 PRIVATE VAULT
• Keep private notes, photos and voice notes
• Locked with your own PIN and encrypted on our servers
• Deleted notes wait in the bin for 30 days so you can bring them back

✨ AND MORE
• Melo, a friendly guide who shows you around and cheers you on
• Today's news in Telugu and English, read in the app from the publishers' own pages
• Today's weather on your Home screen (optional, approximate location only)
• Home-screen widgets with your streak
• Find friends by User ID and see their streak (only if they turn on their public profile; report or block anyone)
• Sign in with email or Google
• No ads

We don't sell your data. You can delete your account and everything in it at any time, in the app or on the web.
```

**App icon:** 512 × 512 PNG, max 1 MB (the Memo "M" logo).

**Feature graphic:** 1024 × 500 PNG or JPG: `play-store/04-graphics/feature-graphic/feature-1024x500.png`. The 512 icon: `play-store/04-graphics/app-icon/icon-512x512.png`.

**Phone screenshots:** 2 to 8, PNG or JPG, 9:16 (for example 1080 × 1920). Suggested order:
1. Home (streak, goals, Melo)
2. A reminder ringing like an alarm
3. Reminder editor with "Ring like an alarm" and "Also send on WhatsApp"
4. A goal with its daily habits
5. Streak history and badges
6. Vault (locked with PIN)

Tablet screenshots are optional (only needed to show up for tablets).

---

## 3. Store settings (Grow → Store presence → Store settings)

| Field | Value |
|---|---|
| App category | Productivity |
| Tags | Productivity, To-do list, Reminder, Habit tracker (pick up to 5 from Google's list) |
| Email address | your support Gmail |
| Phone number | leave empty (optional) |
| Website | `https://tasks-wvlv.onrender.com/privacy` (optional) |
| External marketing | your choice |

---

## 4. App content (Policy → App content)

### Privacy policy
`https://tasks-wvlv.onrender.com/privacy`

### Ads
**No, my app does not contain ads.**

### App access
**All or some functionality is restricted** → Add instructions. [MANUAL] [OWNER]

Memo has no reviewer bypass, and none should be added. You create a normal
account for Google yourself (you approve creating it; it is never committed to
the repository), and type its details only into Play Console:

1. In the release app, sign up with a mailbox you control and only use for
   this (for example a new Gmail), confirm the 6-digit code, set a strong
   password.
2. Add one goal with a daily habit, one reminder (with "Ring like an alarm"),
   and open the Vault once to set its 4-digit PIN; add one note.
3. Keep this account's public profile off.
4. In Play Console → App access → Add instructions:

| Field | Value |
|---|---|
| Name | `Reviewer account` |
| Username | the reviewer email you created |
| Password | its password |
| Any other information | `Sign in with email and password (no code needed for an existing account). Vault PIN: <the PIN you set>. Everything works with this account; there is nothing to buy. WhatsApp reminders are sent only to a number whose owner replies YES to Memo's WhatsApp message, so use your own number to try it.` |

Change the password after review if it was ever shared outside Play Console.

### Content rating (questionnaire)
- Category: **All other app types** (Reference, News, or Educational / Utility, Productivity, Communication)
- Violence, sexuality, language, drugs, gambling, horror: **No** to all
- Does the app let users interact or exchange content? **Yes**. A user's public profile (name, photo, streak) can be found by User ID; it can be reported and blocked in the app. A reminder can also be sent on WhatsApp to a number the user enters, only after that number's owner replies YES (STOP ends it).
- Does the app share the user's current location with other users? **No**
- Does the app allow users to buy digital goods? **No**
- Is it a web browser or search engine? **No**

Expected rating: Everyone / PEGI 3 / IARC 3+ (with "Users Interact").

### Target audience and content
**Decided 8 Dec 2026: 18 and over only.**
- The terms say 18+, and so do the privacy policy and the sign-up and sign-in notice ("you confirm you are 18 or older"). The policy says an account found to belong to someone under 18 is closed.
- Target age groups: tick **18 and over** only.
- **Could the app unintentionally appeal to children? No.**
- Why "No" is honest, and what to watch:
  - Memo is a productivity tool: reminders, alarms, goals and a PIN Vault. It has no games, children's content or child characters.
  - Melo is a stylised letter "M" brand mascot. The welcome story shows a family, with adult main characters (Mom, Satya, Riya).
  - The story includes a child (Aarav) and has a cartoon 3D look, which is the part a reviewer could question.
  - Keep the store screenshots on the app's adult use (reminders, goals, Vault). Don't lead with the story or Melo-only shots, and don't use child-directed words ("kids", "fun for all ages").
  - If Google disagrees, it asks you to justify or to change the audience. You'd answer with the points above, or remove the story's child scene from the listing.
- **Age check:** no birth date is asked for or stored (data minimisation). The notice above is the confirmation. Google doesn't require an age screen for an 18+ app outside the Families programme. [OWNER] If you ever want a stronger check, a one-time "I'm 18 or older" tick before sign-up would be the next step (not built).

### News app
**No**

### Data safety
Final answers for this release (8 Dec 2026), checked against the release build and the code.
- WhatsApp reminders are on in the app (`WHATSAPP_REMINDERS_ENABLED=true`) and sent through MSG91, only to numbers that replied YES.

Google's definitions applied:
- **Collected:** the app sends data off the phone, to Memo's server or anyone else.
- **Shared:** data passed to a third party, except a **service provider** processing it on Memo's behalf under Memo's instructions, or a transfer the user starts and expects (for example their own public profile, which they turn on and which others see only after they accept the guidelines).

Section 1 – Data collection and security:

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (HTTPS only; cleartext is off in the release build) |
| Which account creation methods does your app support? | **Username, password, and other authentication** (sign-up is confirmed with a 6-digit code sent by email) and **OAuth** (Sign in with Google) |
| Do you provide a way for users to request that their data is deleted? | **Yes** (in the app: Settings → Delete account; on the web: the account deletion URL) |

Section 2 – Data types:

| Data type | Collected | Shared | Required / optional | Purposes | Ephemeral |
|---|---|---|---|---|---|
| Personal info → **Name** | Yes | No | Required | App functionality, Account management | No |
| Personal info → **Email address** | Yes | No | Required | App functionality, Account management | No |
| Personal info → **User IDs** | Yes | No | Required | App functionality, Account management | No |
| Personal info → **Phone number** | Yes | No | Optional | App functionality (the WhatsApp number on a reminder) | No |
| Location → **Approximate location** | Yes | **Yes** (Open-Meteo) | Optional | App functionality (weather on Home) | No |
| Photos and videos → **Photos** | Yes | No | Optional | App functionality (profile photo, Vault photos) | No |
| Audio → **Voice or sound recordings** | Yes | No | Optional | App functionality (Vault voice notes) | No |
| App activity → **Other user-generated content** | Yes | **Yes** (Google Gemini: what the user says to Melo, as text) | Required | App functionality (goals, daily habits, reminders and their notes, Vault notes, reports about profiles; Talk to Melo) | No |
| App activity → **Other actions** | Yes | No | Optional | App functionality (blocks, streak and badge progress) | No |
| Messages → **Other in-app messages** | Yes | No | Optional | App functionality (a reminder's text sent on WhatsApp to the number that agreed) | No |

Why each answer:
- **Public profile** (name, photo, User ID, streak): **collected, not shared.** Other users see it only because the user turned it on. Search needs the exact ID; there's no browsing.
- **Phone number:** the user types a WhatsApp number on a reminder; it's stored with the reminder and in the YES/STOP record (kept without a name). **Collected, not shared:** MSG91 delivers the message on Memo's behalf as a service provider.
  - MSG91 also posts *inbound* messages (YES, STOP) to Memo when someone writes to Memo's WhatsApp number. That isn't data the app collects from its user.
- **Messages:** a reminder's text goes to another person's WhatsApp, so it's declared as **Other in-app messages** (collected, not shared; MSG91 is a service provider). Declaring it is the cautious choice; the same text is also covered by "Other user-generated content".
- **Approximate location:** the phone sends rounded coordinates **straight to Open-Meteo** (Memo's server never sees them), so it's *collected*.
  - It's declared **shared**: Memo has no agreement with Open-Meteo that makes it a service provider.
  - **Not ephemeral:** Memo can't confirm how Open-Meteo handles requests.
  - **[MANUAL]** If you check Open-Meteo's terms and are satisfied it only processes the request on your behalf, you may answer Shared: No. Leave it Yes if unsure.
- **Service providers (not shared)** **[MANUAL: confirm you accept each one's data-processing terms in your account]:**
  - Render (hosting and logs)
  - Supabase (database)
  - your email provider: Brevo, Resend or SMTP, whichever is set on Render. It receives name and email to send codes.
  - MSG91 (WhatsApp delivery): receives the WhatsApp number, the user's name and the reminder's text and time.
  - Google: Sign-in, which the user starts. Play itself isn't counted.
- **Server logs and IP addresses:**
  - Render keeps request logs (IP address, time, path; secrets masked) for security and rate limiting, for Render's log period **[MANUAL: check your Render plan's log retention]**.
  - They aren't used for analytics, ads or location, and the IP isn't stored in Memo's database.
  - Google's data types have no IP-address entry, and IP addresses used only to run and protect the service aren't declared as another type, so **no row** is added.
- **Talk to Melo (voice, added 10 Dec 2026):** the phone's speech recognizer turns speech into text on the phone (Memo never receives audio). The text goes to Memo's server and on to **Google Gemini (free tier)** to understand it; it isn't stored or logged by Memo.
  - **Gemini's free tier lets Google use submitted content to improve its products** (human review possible), so Google is *not* acting only as Memo's service provider: declare **Other user-generated content → Shared: Yes**, purpose App functionality, optional, and **Ephemeral: No** (Google may keep it).
  - **[MANUAL]** If you move Gemini to a paid (billing-enabled) key, Google stops using the content for its products; then it's a service provider and this can go back to Shared: No.
  - No new Audio row: no voice recording leaves the phone (the existing Audio row is for Vault voice notes).
  - **"Hey Melo" wake word:** opt-in (Melo asks once; Settings → Melo). An offline Vosk model inside the APK (`vosk-model-small-en-in-0.4`, Apache-2.0, ~37 MB, so the download grows by about that much) listens only while Memo is in the foreground (any screen, paused on Talk to Melo and Vault notes); audio is processed on the device and never stored or sent, so nothing new to declare. It is not a background or foreground-service mic use (Android shows its green mic dot while it listens).
  - Voice can also open screens ("change my password"). Risky ones (delete account, password, log out, wallet, WhatsApp plan) only open; nothing is deleted, changed or paid by voice.
- **Not collected:** financial or payment info (no payment SDK in this build), health, contacts, calendar, files, messages, web history, device or advertising IDs, crash logs, diagnostics, precise location.

Security practices shown on the listing: data encrypted in transit; users can request deletion. Don't tick an independent security review.

### Government apps
**No**

### Financial features
**My app doesn't provide any financial features.**

### Health apps
**No / none**

### Full-screen intent (Policy → App content → Full-screen intent)
Choose **Alarm** (core functionality: the user sets alarm-style reminders for a time they choose):
> Memo is a reminder app with user-set alarms. When a reminder the user marked "Ring like an alarm" goes off, Memo shows it full screen over the lock screen and rings for the length the user chose (10, 30 or 60 seconds), with a Stop button. Only reminders the user marked as alarms use the full-screen intent; all other notifications are normal. On Android 14 and later, if the user turns off "Full-screen notifications" for Memo, the alarm still rings as a normal notification, and Memo explains this and links to the setting.

### Other permissions (no form, but if Google asks)
| Permission | Why |
|---|---|
| Exact alarms (`SCHEDULE_EXACT_ALARM`) | Reminders ring at the exact minute the user set. If it's off, Memo asks once after saving a reminder and links to the setting; reminders still arrive, possibly late |
| Notifications (`POST_NOTIFICATIONS`) | To show reminders. If it's off, Memo says so after saving a reminder and in Settings, with a link |
| Full-screen notifications (`USE_FULL_SCREEN_INTENT`) | Alarm reminders over the lock screen (declared above) |
| Do Not Disturb access (`ACCESS_NOTIFICATION_POLICY`, added by the notification library) | Not requested from the user; alarm channels are marked to ring through Do Not Disturb where the user allows it |
| Microphone | Only while recording a voice note in the Vault, or while the user talks to Melo (Talk to Melo: the phone's speech recognizer turns it into text; no audio leaves the phone), and, if the user turned on "Hey Melo", while Memo is open to hear Melo's name (offline, on the device) |
| Approximate location | Optional, shows the local weather on Home |
| Run at startup (`RECEIVE_BOOT_COMPLETED`) | Re-schedules reminders after the phone restarts |
| Vibrate, wake lock, foreground service, network state | Used by the notification library to ring and vibrate alarms and to check the connection |

---

## 5. Release

1. **Setup → App signing:** use Play App Signing (Google holds the app signing key; you upload with your existing upload key).
2. **Build the AAB:** `cd MyApp/android && ./gradlew bundleRelease` → `MyApp/android/app/build/outputs/bundle/release/app-release.aab`. It's signed with the existing upload key (certificate SHA-256 `9D:39:A1:8D:A9:22:0A:55:C2:58:FE:CD:B7:FE:A3:7A:A2:CB:78:AF:73:27:5E:A4:0D:03:DB:E9:27:9C:84:5C`); Razorpay is left out automatically (`MyApp/react-native.config.js`).
3. **Testing → Internal testing** first (yourself), then **Closed testing**.
4. **Production** when allowed (see the note below).

**Release name:** `2.2 (3)` (first release was `2.1 (1)`)

**Release notes** (max 500):

```
<en-GB>
What's new:
• Repeating reminders: every day, week, month or year (birthdays, bills, subscriptions)
• "Plans" are now Goals, and "tasks" are Daily habits
• A fresh look for your goals on Home
• Today's news in Telugu and English, gliding along the top of Home
• Clearer help on how streaks work
• Looks right on small phones and with large text
</en-GB>
```
First release (2.1) notes, for reference: Welcome to Memo! • Reminders that can ring like an alarm • Reminders on WhatsApp, to a number that agreed • Goals with small daily habits • Streaks and badges to keep you going • A private Vault locked with your PIN • Report or block any public profile
(Check §6 steps 4 and 5 before submitting: WhatsApp sending on, webhooks on, YES/STOP tested.)

---

## 6. Things that will block you if missed

1. **New personal developer account:** Google requires a **closed test with at least 12 testers for 14 days in a row** before you can apply for production. Add 12+ friends' Gmail addresses to a closed testing track and ask them to install it and keep it.
2. **Google sign-in after Play signing:** Play re-signs the app with its own key. Copy the **App signing key SHA-1** from Play Console → Setup → App signing, and add an Android OAuth client for `com.memomelo.app` with that SHA-1 in Google Cloud Console. Without it, "Sign in with Google" fails for everyone who installs from Play.
3. **APKPure users:** an APKPure install is signed with your upload key and a Play install with Google's key, so a phone can't update from one to the other. They need to uninstall first.
4. **WhatsApp sending must be on in production for this release** [MANUAL, read-only check unless something is wrong]:
   1. On **both** Render services (tasks-wvlv, tasks-singapore), `WHATSAPP_SENDING_ENABLED` must be missing or `true`. If you set it to `false` earlier, delete it or set it to `true` (with a redeploy) on both.
   2. Both services also need `MSG91_AUTH_KEY`, `MSG91_WHATSAPP_INTEGRATED_NUMBER`, the approved template settings (`MSG91_WHATSAPP_TEMPLATE_NAME`, `_NAMESPACE`, `_STYLE`) and `MSG91_INBOUND_SECRET`. Without them nothing is sent.
   3. `WHATSAPP_UNLIMITED` is `true` by default (free, no 3-reminder limit). Keep it: buying the plan is off in this build, so with `false` users would hit a limit they can't lift.
   4. Emergency stop (any time, no new app version): set `WHATSAPP_SENDING_ENABLED=false` on both services. Due reminders are then closed as "not requested" and never sent later; STOP is still recorded. To also hide the option in the app, set `WHATSAPP_REMINDERS_ENABLED = false` in `MyApp/src/config/env.ts` in a new version.
5. **MSG91 webhooks must be on and YES/STOP tested before submitting**, or nobody's YES reaches Memo and no WhatsApp reminder is ever sent. [MANUAL] Steps:
   1. MSG91 → WhatsApp → Webhook: open each of the two Memo webhooks (inbound messages; delivery reports if you use them).
   2. Check the URL is `https://tasks-wvlv.onrender.com/api/v1/whatsapp/inbound` (the backup server works too). Prefer sending the token as the header `x-memo-token: <MSG91_INBOUND_SECRET>` instead of `?token=` in the URL.
   3. Status **On** → Update.
   4. Test with your own phone: create a reminder for your number, reply **YES**, check it shows as allowed; reply **STOP**, check it shows as stopped.
   5. Because the old token appeared in screenshots, rotate it (with your approval): on both Render services set `MSG91_INBOUND_SECRET` to `NEW,OLD` (both accepted), update MSG91 to the new token, test, then set it to `NEW` only.
6. **Render:** keep the server running (it pings itself), since the reviewer may test at any time. Before deploying this version, check on both services [MANUAL]: `JWT_SECRET` (32+ random characters, not the old default), `VAULT_ENCRYPTION_KEYS`, an email provider (`BREVO_API_KEY`, `RESEND_API_KEY`, or `SMTP_USER` + `SMTP_PASSWORD`), and `ADMIN_PASSWORD` (12+ characters, not the old default) if `ADMIN_EMAIL` is set. The new server refuses to start without them, and Render then keeps the previous version running. Do not set `APP_ENV` to anything but `production` there.
7. **Supabase Data API** [MANUAL]: after the database migration runs, turn off the Data API (Supabase dashboard → Project Settings → Data API: switch it off, or remove `public` from Exposed schemas; the menu name may differ slightly), then check `https://<project>.supabase.co/rest/v1/users` with the anon key returns an error.
