# User support

Status: **COMPLETE** (procedures). Contact: the support email (`SUPPORT_EMAIL`), shown on `/support` and `/privacy` and in Play.

## Common requests

| Request | Answer / action |
|---|---|
| Reminder didn't ring | Ask for phone model and Android version; point to `/support` (permissions, battery saving). Check if it's a known OEM issue |
| WhatsApp reminder not arriving | Ask whether the number replied YES; check `whatsapp_contacts` status and MSG91 logs (never share other users' numbers) |
| Didn't get the email code | Spam folder; wait a minute; check the email provider logs |
| Forgot Vault PIN | Vault → Forgot PIN? (needs the account password). Google-only accounts may not have a usable password: they can set one with Forgot password first (**verify** this path once) |
| Delete my account | Point to the in-app path and `/account/delete` |
| Delete my account, can't access my email | Verify ownership: ask for the account email, User ID, display name and approximate sign-up date, from the address they now use. If convinced, disable the account in the admin screens and delete it in the database (only you, with a record). Reply when done |
| Report a profile or WhatsApp abuse | Look up the User ID; review; act per the community guidelines (disable the account, remove the photo); reply to the reporter without sharing the other person's details |
| Copy of my data | No export feature. Prepare it manually from the database (their rows only), send it securely, keep a note. **OWNER DECISION:** consider an export feature |
| Privacy questions | Answer from the privacy policy; don't promise anything it doesn't say |

## Rules

- Never ask for passwords, PINs or codes.
- Never send one user's data to another.
- Keep a simple log (date, request type, done) for privacy and deletion requests.
- Admin screens never show Vault content; don't try to read it.
