# Reviewer account setup

Status: **MANUAL ACTION REQUIRED.** Creating an account on production changes production data, so it's yours to do (or to approve). No account has been created.

Goal: Google's reviewer can sign in and see every feature without your email, an email code, your WhatsApp or an admin account. **No login bypass** is added to the app.

## 1. Make a dedicated mailbox

Create a new email address used only for this (for example a new Gmail account named for Memo review). Don't use your personal or support address. You need it once, to receive the sign-up code.

## 2. Create the Memo account (on a phone with the release or Play build)

1. Open Memo → **Create account**. Name: `Play Reviewer`. Email: the new mailbox. Password: a long random password (store it in your password manager).
2. Enter the 6-digit code from the email. The account is now verified, so the reviewer won't need a code.
3. **Do not** make this account an admin.

## 3. Add demo content (made-up only)

| Area | Add |
|---|---|
| Plans | "30 days of fitness" (today → +30 days) with tasks "Walk 20 minutes", "Drink 8 glasses of water"; "Read every day" with "Read 10 pages". Tick a few tasks |
| Reminders | "Call the bank" tomorrow 10:00; "Water the plants" in 3 days; "Team meeting" next week with "Ring like an alarm" on |
| Vault | Set PIN (a test-only PIN, not one you use anywhere). Notes: "Gift ideas" (text), "Trip packing list" (text), one photo note of a landscape, one 5-second voice note |
| Profile | Leave **Public profile off** (reviewers can still see the setting) |
| WhatsApp | Leave empty (needs a real second phone to reply YES) |

## 4. Store the credentials safely

- Put the email, password and Vault PIN **only** in Play Console → App content → App access, and in your password manager.
- **Never** commit them to Git, write them in these docs, or paste them in chat.

## 5. Keep it working

- Plans are deleted the day after their end date and reminders 7 days after their time. **Re-check the account before each submission**, and use plans with long end dates (for example 1 year) so content doesn't disappear during review.
- Don't change the password while a review is in progress.
- Render's free plan sleeps; the server pings itself every 10 minutes, but the first request after a deploy can take ~30–60 s. Mention "first load may take up to a minute" in the instructions.

## 6. Test it like a reviewer

On a clean phone (or after clearing app data): install from the internal testing track → sign in with the reviewer credentials → open every tab → unlock the Vault with the PIN → create a reminder 2 minutes ahead with "Ring like an alarm" → lock the phone → it rings.
