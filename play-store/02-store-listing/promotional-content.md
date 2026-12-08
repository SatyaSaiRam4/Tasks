# Promotional content

Status: **COMPLETE** for text; **OPTIONAL** for video.

## Character counts (checked 8 Dec 2026)

| Text | File | Characters | Limit |
|---|---|---|---|
| App title | [app-title.txt](app-title.txt) | 25 | 30 |
| Short description | [short-description.txt](short-description.txt) | 78 | 80 |
| Full description | [full-description.txt](full-description.txt) | 1,496 | 4,000 |
| WhatsApp add-on paragraph | [full-description-whatsapp-addon.txt](full-description-whatsapp-addon.txt) | 169 | (added to the full description later) |

## Why the full description leaves out WhatsApp for now

WhatsApp reminders need the recipient's YES, and the YES/STOP replies don't reach Memo in production while the MSG91 webhooks are disabled ([../RELEASE_BLOCKERS.md](../RELEASE_BLOCKERS.md) RB-04). Google's policy doesn't allow listing features that don't work. Once a real YES and STOP have been tested end to end on production, add the paragraph from `full-description-whatsapp-addon.txt` after the PRIVATE VAULT section (total 1,667 characters).

## Wording rules followed

- No claim that reminders always arrive. The description says they depend on phone settings.
- No "end-to-end encryption". The Vault is encrypted on Memo's servers with a server key.
- No rewards, money, points-for-cash or purchases (both switched off).
- No ranking words ("best", "#1"), no other apps' names, no emoji in the title.

## Promotional video (optional)

Not needed. If you make one: a YouTube link, public or unlisted, ads off, 30–120 seconds showing the real app (Home → create a reminder → alarm ringing → a plan with tasks → streak → Vault). Put the link in Main store listing → Video.

## Release notes for the first version

See [../09-release/release-notes.txt](../09-release/release-notes.txt).
