# Feature access guide

Where each feature lives and what it needs, for reviewers, testers and you. Bottom tabs: **Home, Plans, Reminders, Vault, Profile**; Settings opens from the Profile tab.

| Feature | Where | Needs | Reviewer can test? |
|---|---|---|---|
| Sign in (email) | First screen → Sign in | Reviewer account | Yes |
| Sign up + email code | Create account | A real mailbox | Not needed (account pre-verified) |
| Google Sign-In | Sign-in screens | A Google account; **OAuth client for the Play signing key (RB-07)** | Yes, once RB-07 is done |
| Forgot password | Sign in → Forgot password? | Access to the mailbox | Optional |
| Home (streak, plans, Melo) | Home tab | — | Yes |
| Plans and daily tasks | Plans tab, Home | — | Yes |
| Reminders | Reminders tab | Notification permission | Yes |
| Alarm-style reminder | Reminder editor → Ring like an alarm | Notifications, exact alarms; full-screen permission on Android 14+ | Yes |
| Streak history, badges | Home → streak / Consistency | Some history (demo ticks) | Yes |
| Vault (notes, photos, voice) | Vault tab | PIN; microphone for voice; photo picker | Yes |
| Vault bin and restore | Vault → bin icon | A deleted note | Yes |
| Forgot Vault PIN | Vault lock → Forgot PIN? | Account password | Yes |
| WhatsApp reminder | Reminder editor → also send on WhatsApp | Second phone replies YES; **MSG91 webhooks enabled (RB-04)** | Optional, not needed |
| Weather | Home | Approximate location permission | Yes |
| Widgets | Phone home screen → widgets → Memo | — | Yes |
| Public profile / Find a friend | Profile tab → Settings → Privacy; Profile tab → Find a friend | Another account's User ID | Optional |
| Legal & support links | Profile tab → Settings → Legal & support | Internet | Yes (after deployment) |
| Delete account | Profile tab → Settings → Account → Delete account; web `/account/delete` | Email code | Don't use on the review account |
| Admin screens | Only for ADMIN accounts | — | **Not given to reviewers** |
| Purchases, rewards | — | — | Switched off in this build |
