# Data Retention Policy

| | |
|---|---|
| Policy text (single source of truth) | [`Backend/app/modules/pages/policies/data-retention.md`](../../Backend/app/modules/pages/policies/data-retention.md) |
| Public page | `https://tasks-wvlv.onrender.com/data-retention` |
| Status | **IN PROGRESS.** Written and tested locally (8 Dec 2026). **Not live until the backend is deployed** (needs your approval) |
| In the app | Linked from the privacy policy, support page and every policy page's menu |

Edit the text only in the source file above: the web page is rendered from it, so the two can't drift apart. Placeholders `{{contact}}` (support email) and `{{developer}}` (developer name) are filled in by the server from `SUPPORT_EMAIL` and `DEVELOPER_NAME`.

## Verified retention periods

All from `Backend/app/modules/maintenance/service.py` (nightly job at 20:30 UTC = 02:00 IST, `Backend/app/workers/reminder_worker.py`) and `Backend/app/core/config.py`.

| Data | Rule in code | Period |
|---|---|---|
| Plans (`tracks`) and tasks (`actions`) | `end_date < user's local today` or soft-deleted | The day after the end date |
| Reminders | `completed_at`, `remind_at` or (cancelled and `updated_at`) older than `CLEANUP_AFTER_DAYS` | 7 days |
| Vault bin | `deleted_at` older than `VAULT_BIN_DAYS` | 30 days |
| Sign-in sessions | expired, or revoked more than a day ago | ≤ 30 days + 1 day |
| Verification, reset and deletion codes | expired more than a day ago | 10–15 minutes + 1 day |
| WhatsApp send records (`whatsapp_usage`, not counted toward a plan) | older than 30 days | 30 days |
| WhatsApp inbound log and seen-message ids | older than 7 days | 7 days |
| WhatsApp consent (YES/STOP) per number | never cleaned | No limit (**OWNER DECISION**) |
| WhatsApp auto-reply timestamps | never cleaned | No limit (**OWNER DECISION**) |
| Accounts and everything else | until the user deletes them or the account | Account lifetime |
| Deleted accounts | immediate cascade | Immediately |
| Server logs (with IP) | Render's log retention | **MANUAL VERIFICATION REQUIRED** (Render dashboard → Logs; depends on plan) |
| Database backups | Supabase's plan | **MANUAL VERIFICATION REQUIRED.** On the free plan there are no downloadable backups (see [../08-security/database-security.md](../08-security/database-security.md)) |
| Inactive accounts | no rule | Kept until deleted. **OWNER DECISION:** consider removing accounts inactive for e.g. 2 years |

Changing a period means changing the code or the env setting **and** the source text `data-retention.md` in the same commit.
