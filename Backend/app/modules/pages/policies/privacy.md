# Memo Privacy Policy

Effective date: 10 December 2026

Memo is an app for reminders, plans with daily tasks, streaks and a private PIN-locked Vault. It is developed and run by {{developer}} ("we"). This policy explains what information Memo collects, why, who helps us process it, how long it is kept and the choices you have. Questions or requests: {{contact}}.

Memo does not sell your data, does not show ads, and does not use advertising or analytics tools.

## Information you give us

- **Account:** your name, email address and password. The password is stored only as a secure hash (Argon2), never as text. We also keep your time zone, so reminders and streaks follow your day, and a short User ID that Memo creates for you.
- **Sign in with Google:** if you choose it, Google tells Memo your name, your email address and an ID for your Google account. Memo does not receive your Google password, contacts or photos.
- **What you create:** plans, daily tasks, reminders (their text, time and notes), streak history, badges, app settings and an optional profile photo.
- **Private Vault:** notes, photos and voice notes you save in the Vault, and a hash of your Vault PIN.
- **WhatsApp reminders (optional):** the phone numbers you add to receive a reminder on WhatsApp, and the reminder text and time sent to them. See "WhatsApp reminders" below.
- **Streak rewards (paused):** streak rewards are switched off. If you used them before, your points and any payout request you made, including the mobile number you gave for the payout, are kept with your account.
- **Payments:** buying WhatsApp plans is not available yet, and Memo does not collect any payment information.

## Information collected when you use Memo

- **Sign-in sessions:** when you sign in, Memo keeps a record of the session (a hashed token and when it expires) so you stay signed in and can sign out of every device.
- **Server logs:** like most online services, Memo's servers record each request (including the IP address, time and the address requested) in logs used to keep the service running and secure, for example to limit repeated failed sign-ins.
- **Codes:** the 6-digit codes we email to confirm your address, reset your password or delete your account are stored only as hashes until they are used or expire.

## Permissions on your phone

- **Notifications and alarms:** used to show your reminders, including full-screen alarm-style reminders if you turn that on. Reminders are scheduled on your phone.
- **Microphone:** used only while you record a voice note in the Vault, while you talk to Melo, or, if you turned on "Hey Melo", to hear his name while Memo is open (see "Talk to Melo" below).
- **Approximate location (optional):** used to show the local weather on the Home screen. Your phone's rough (city-level) location is sent, rounded to about 1 km, from your phone directly to the weather service Open-Meteo, and your phone's built-in location service (which may use Google) turns it into a city name. Your location is **never** sent to or stored on Memo's servers.
- **Photos:** you choose photos with the phone's photo picker; only the photos you pick are uploaded, made smaller first.

You can turn off any of these in your phone's settings. Memo keeps working without them; only the matching feature stops.

## Talk to Melo (voice)

You can add a goal or a reminder by talking to Melo, or ask him to open a place in the app (for example "change my password"). For things like changing your password or deleting your account he only opens the screen; you do the rest there yourself. While you talk, your phone's own speech recognition (on most phones, Google's) turns your voice into text; Memo does not record or keep your voice. The text is sent to Memo's servers to work out the goal or reminder, and from there to **Google's Gemini service**, which helps understand it. Memo does not keep the text: it is used for that one request and not stored or logged (only its length and whether it was understood). Nothing is saved until you tap "Add it", and then only the goal or reminder itself, like one you type.

Memo uses Gemini's free service. Under Google's terms for it, **Google may keep what is sent and use it to improve its products, and people at Google may read it**. So please don't say anything private or sensitive (passwords, health or money details) to Melo; type those reminders instead. If Gemini is unavailable, Memo's own server understands simple sentences without it. Talking to Melo is optional: everything can still be typed.

**"Hey Melo".** If you say yes when Melo asks (or turn it on in Settings → Melo), you can call him by saying "Hey Melo". To hear his name, Memo listens with a small speech model that runs entirely on your phone, on any screen while Memo is open (it pauses while you record a voice note), and it stops whenever Memo is in the background. That listening is never recorded, kept or sent anywhere. Only after you call him does Talk to Melo start, as described above. You can turn it off at any time in Settings.

## What we use information for

- To provide Memo's features: keeping your data in sync between your devices, showing and sending the reminders you set, working out streaks and badges, and showing your public profile if you turn it on.
- To send WhatsApp reminders, only to numbers whose owner agreed (see below).
- For sign-in and account security, including emailing sign-up, password-reset, Vault and account-deletion codes and notices.
- To prevent abuse, fix problems and keep the service running.

We do not use your information for advertising, and we do not build profiles for anyone else.

## WhatsApp reminders

When you add a phone number to a reminder, Memo first sends that number a WhatsApp message (with your name) asking its owner to reply YES. Memo sends reminders to the number only after a YES, and stops at once if its owner replies STOP. For each number we keep whether its owner replied YES or STOP, so that a STOP is always respected, even after the reminder or your account is deleted. Messages sent to Memo's WhatsApp number are kept for 7 days, with phone numbers masked, to run and check the service. Read the full [WhatsApp consent policy](/whatsapp-consent).

## Public profile (optional)

Your profile is private unless you turn on **Public profile** in Settings. When it is on, other signed-in Memo users who know your User ID can see your name and, if you choose, your profile photo, current streak, best streak and badges. Your Vault, reminders, plans and tasks are never shown to anyone. Turn it off at any time in Settings.

If you report or block someone, we keep the report (who sent it, about whom, the reason, any note you add, and the name the profile showed) or the block, so we can review reports and enforce blocks. The person you report isn't told who reported them. Reports and blocks are deleted with either account; reviewed reports are otherwise kept as a record of moderation decisions.

## Who helps us run Memo

These companies process data only to provide their service to Memo:

- **Render** (servers) and **Supabase** (database), where Memo's data is processed and stored.
- **MSG91**, which sends Memo's WhatsApp messages through WhatsApp (Meta) and passes replies back to Memo.
- **An email delivery provider** (Brevo, Resend or an email server, depending on configuration), which delivers sign-in and account emails.
- **Google**, if you choose to sign in with Google.
- **Google (Gemini)**, when you talk to Melo: the text of what you said, to understand it. Unlike the companies above, Google may also use it to improve its own products (see "Talk to Melo").
- **Open-Meteo**, which returns the weather for the approximate location your phone sends it.

We share information otherwise only if the law requires it, or to protect the safety of people or the service. Read more about each provider in our [third-party services list](/privacy#third-party-services).

## Third-party services

| Service | What it receives | Why |
|---|---|---|
| Render | All data sent between the app and Memo's servers | Hosting |
| Supabase | All data Memo stores | Database |
| MSG91 / WhatsApp (Meta) | WhatsApp numbers, your name (in the YES request), reminder text and time, and replies | Sending WhatsApp reminders |
| Email provider | Your email address and the email's content | Sign-in and account emails |
| Google | Sign-in request from your phone | Sign in with Google |
| Open-Meteo | Rounded approximate location, from your phone | Weather on Home |

## How data is stored and protected

- Data travels between the app and Memo's servers over encrypted connections (HTTPS).
- Passwords, PINs, session tokens and emailed codes are stored only as hashes.
- Vault notes, photos and voice notes are encrypted by Memo before they are stored, with a key kept on Memo's servers (not on your phone). This means Memo's servers can decrypt them to show them to you; it is not end-to-end encryption. Your PIN controls access in the app.
- The database provider encrypts stored data at rest. Other data (for example plans and reminders) is not additionally encrypted by Memo.
- Memo's admin screens never show Vault content.
- Our service providers may process data in countries other than yours. Memo's database is hosted in the AWS Asia Pacific (Mumbai) region.

No method of storing or sending data is completely secure, but we work to protect your information.

## On your phone

To work offline, Memo keeps a copy of your everyday data (not your Vault) in the app's private storage on your phone, and home-screen widgets keep your streak, today's progress, your next reminder and the weather. This copy and the widgets' details are cleared when you sign out.

## How long we keep information

Your data is kept while you have an account, except:

- Plans and their tasks are removed the day after their end date.
- Reminders are removed 7 days after their time (or after they were completed or cancelled).
- Vault notes in the bin are removed after 30 days.
- Ended sign-in sessions are removed a day after they end, and emailed codes a day after they expire.
- WhatsApp replies to Memo's number are kept for 7 days.

When you delete your account, everything that belongs to it is deleted at once. A few records are kept without your name: each WhatsApp number's YES or STOP answer (so a STOP is still respected) and, if any exist, payment records where accounting rules require them. Copies in our providers' backups and logs expire on their own schedules. Read the full [data retention policy](/data-retention).

## Your choices and rights

- See, edit or delete your plans, tasks, reminders and Vault notes at any time in the app.
- Change your name and photo, and turn your public profile on or off, in Settings.
- Anyone can reply STOP to Memo's WhatsApp messages to stop receiving them.
- **Delete your account:** in the app (Settings → Account → Delete account) or on the web at [/account/delete](/account/delete).
- To ask for a copy of your data, or for any other privacy request, contact {{contact}}.

Depending on where you live, you may have further rights under local law, such as the right to complain to a data protection authority.

## Children

Memo is for adults aged 18 and over. It is not directed at children or teenagers, and we do not knowingly collect data from anyone under 18. If you believe someone under 18 has an account or has given us information, contact us and we'll delete the account and its data.

## Changes to this policy

If this policy changes, we'll update it on this page and change the effective date above. For important changes we may also tell you in the app or by email.

## Contact

{{contact}}
