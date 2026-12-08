# WhatsApp Consent Policy

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/whatsapp-consent.md`](../../Backend/app/modules/pages/policies/whatsapp-consent.md) |
| Public page | `https://tasks-wvlv.onrender.com/whatsapp-consent` |
| Status | **IN PROGRESS.** Written and tested locally; live after deployment. The **production behaviour it describes is BLOCKED** until the MSG91 webhooks are enabled (RB-04) |
| In the app | Settings → Legal & support → WhatsApp consent |

## Implementation checked (8 Dec 2026)

| Policy statement | Code | Verified |
|---|---|---|
| Optional; off unless a number is added | `Backend/app/modules/reminders` (number is optional) | Yes |
| First message names the requester and asks for YES | `consent_variables(..., user.display_name)` in `Backend/app/modules/whatsapp/service.py` | Yes (template `memo_scheduled_task_update`, 2 values) |
| No reminders before YES | `subscriptions/service.py` `can_send`, consent check at save (409 without YES) | Yes, tests in `tests/test_whatsapp_consent.py` |
| YES words (YES/START/OK/ALLOW/HAAN, 👍) and STOP words (STOP/UNSUBSCRIBE/CANCEL/END/QUIT/NO, 👎) | `whatsapp/service.py` | Yes |
| STOP applies for every user (consent is per number) | `WhatsAppContact.phone` is the primary key | Yes |
| At most 3 asks a day | `whatsapp/service.py` (refusal counter) | Yes |
| Automatic answer to other messages | `AUTO_REPLY` in `whatsapp/service.py` | Yes (text identical to the policy) |
| A YES counts for 7 days after the ask | `LATE_GRACE = 7 days` | Yes |
| Inbound log kept 7 days, numbers masked | `maintenance/service.py`, `mask()` | Yes |
| Messages sent through MSG91 and the WhatsApp Business Platform | `Backend/app/integrations/msg91.py` | Yes |
| **Replies actually reach Memo in production** | MSG91 webhooks "MemoWhatsup" and "Memo WhatsApp Inbound" | **NO: both Disabled** in MSG91 (as of the last check). **BLOCKED** |

## Before advertising WhatsApp reminders

1. In MSG91 → Webhook, enable both webhooks and press Update.
2. Rotate `MSG91_INBOUND_SECRET` (it appeared in a screenshot) on both Render services and in both webhook URLs.
3. Test with a real second phone: ask → YES turns green → a reminder arrives → STOP turns red → any other text gets the automatic answer.
4. Then add the WhatsApp paragraph to the store listing (`../02-store-listing/full-description-whatsapp-addon.txt`).

## Meta / WhatsApp rules (MANUAL VERIFICATION REQUIRED)

- The WhatsApp Business Messaging Policy requires opt-in before business-initiated messages and honouring opt-outs. Memo's YES/STOP flow is designed for this; MSG91 and Meta have approved the template, but whether the *consent request itself* is acceptable as a business-initiated template is Meta's call. Check your MSG91 account's quality rating after launch.
- Policy: https://business.whatsapp.com/policy (verify link).
