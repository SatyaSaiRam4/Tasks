# Graphics checklist

Checked 8 Dec 2026 with Python Pillow (`file` and size checks shown below).

| Asset | Play requirement | File | Status | Checked |
|---|---|---|---|---|
| App icon | 512 × 512, 32-bit PNG (with alpha), ≤ 1 MB | [app-icon/icon-512x512.png](app-icon/icon-512x512.png) | **COMPLETE** | 512 × 512, RGBA PNG, 100 KB. Made from `MyApp/assets/memo-app-icon-dark.png`, the same artwork as the launcher icon (`ic_launcher_foreground` on `#171C2C`). Full square; Google rounds the corners itself |
| Feature graphic | 1024 × 500, JPEG or 24-bit PNG (no alpha) | [feature-graphic/feature-1024x500.png](feature-graphic/feature-1024x500.png) | **COMPLETE** (OWNER APPROVAL of the design) | 1024 × 500, RGB PNG, 64 KB. Memo logo (`memo-logo-dark-v2.png`) + "Reminders · Plans · Streaks" in Manrope on the brand navy. No claims, badges or prices. Source: [feature-graphic/feature-source.html](feature-graphic/feature-source.html) |
| Phone screenshots | 2–8; PNG or JPEG; 16:9 or 9:16; each side 320–3840 px | [screenshots/phone/](screenshots/phone/) | **MISSING** | Plan below. To be captured from the real app with demo data |
| 7-inch tablet screenshots | Optional | [screenshots/tablet-7-inch/](screenshots/tablet-7-inch/) | **NOT APPLICABLE** for now | Only needed to be featured for tablets. Memo isn't tablet-optimised |
| 10-inch tablet screenshots | Optional | [screenshots/tablet-10-inch/](screenshots/tablet-10-inch/) | **NOT APPLICABLE** for now | Same |
| Promotional video | Optional YouTube URL | [promotional-video/](promotional-video/) | **NOT APPLICABLE** (optional) | See `../02-store-listing/promotional-content.md` |

**MANUAL VERIFICATION REQUIRED:** Play Console validates the files on upload; re-check the limits shown there.

## Screenshot capture plan (phone)

Rules:
- The real app, a release or debug build, **not mock-ups**.
- A **demo account with made-up data only**. Never a real user's data, real phone numbers or real email addresses.
- One phone, portrait, 1080 × 2400 (or the device's native size, 9:16-ish), status bar tidy (full battery, no notifications). On an emulator, Android's demo mode gives a clean status bar.
- No text added on top, or only short captions that describe what is on screen.

| # | Screen | Demo data to prepare | Shows |
|---|---|---|---|
| 1 | Home | Streak 12, two active plans, one reminder later today, Melo corner on | Daily overview |
| 2 | Reminders list | 4–5 reminders: "Call Mum 6:00 pm", "Pay electricity bill", "Pick up parcel"… | Reminders |
| 3 | Reminder editor | "Ring like an alarm" on, a note filled in | Alarm-style reminders |
| 4 | Alarm ringing (full screen) | A reminder firing on a locked screen | Alarm-style reminders |
| 5 | A plan with daily tasks | "30 days of fitness": "Walk 20 minutes", "Drink 8 glasses of water", some ticked | Plans and tasks |
| 6 | Streak history / badges | A few weeks of history, 2–3 badges | Streaks and achievements |
| 7 | Vault (unlocked) | 3 notes: "Gift ideas", "Trip packing list", a photo note of scenery | Private Vault |
| 8 | Widgets on the home screen | Streak and next-reminder widgets | Widgets |
| (later) | Reminder editor with "Also send on WhatsApp" | A clearly fake number (`+91 90000 00000`) | **Only after WhatsApp YES/STOP is verified in production** (RB-04) |

Order for the listing: 1, 3, 5, 6, 7, 2, 4, 8 (the first 3 show in search results).

### How to capture (emulator, no production data)

1. Start the local stack (already in Docker on this machine: `memo-local-api-1`, `memo-local-db-1`) or run the backend locally against a throwaway database.
2. Point a **debug** build at the local API (`USE_LOCAL_API = true` in `MyApp/src/config/env.ts`, **temporarily; never in a release build**), create the demo account and data in the app.
3. `adb shell settings put global sysui_demo_allowed 1` and the demo-mode broadcasts for a clean status bar.
4. `adb exec-out screencap -p > play-store/04-graphics/screenshots/phone/01-home.png`.
5. Check: `python3 -c "from PIL import Image; print(Image.open('…').size)"`.

Not done in this pass: capturing needs a running emulator session and a temporary change to `env.ts`, which I didn't make without your go-ahead.
