# Production environment checklist (Render)

Status: **MANUAL ACTION REQUIRED.** Check on **both** services: `tasks-wvlv` (primary) and `tasks-singapore` (second account, same database). Don't paste values into chat, Git or these docs; only tick the boxes.

| Variable | Must be | Why | ☐ wvlv | ☐ singapore |
|---|---|---|---|---|
| `USER`, `PASSWORD`, `HOST`, `DB_PORT`, `DATABASE` | Supabase pooler connection | Database | ☐ | ☐ |
| `SUPABASE_SERVICE_ROLE_KEY` | Only if used; **never** in the app; keep secret | Full database access key | ☐ | ☐ |
| `CRON_SECRET` | Long random, if set | Protects cron-style endpoints | ☐ | ☐ |
| `JWT_SECRET` | Long random (≥ 32 chars), same on both services, **not** the default | Token signing (RB-02) | ☐ | ☐ |
| `ADMIN_PASSWORD` | Strong; or the admin's password changed after first start | Default admin (RB-03) | ☐ | ☐ |
| `ADMIN_EMAIL` | Your admin address, not `admin@rememberly.app` | RB-03 | ☐ | ☐ |
| `VAULT_ENCRYPTION_KEYS` | Set, identical on both, **backed up offline** | Vault (RB-16) | ☐ | ☐ |
| `SMTP_DEBUG` | `false` | Codes must be emailed, not logged (RB-14) | ☐ | ☐ |
| `BREVO_API_KEY` or `RESEND_API_KEY` (+ `RESEND_FROM`) or `SMTP_*` | One provider configured | Emails | ☐ | ☐ |
| `SUPPORT_EMAIL` | Your support address | Policy pages | ☐ | ☐ |
| `DEVELOPER_NAME` | Developer name exactly as on Play | **New**: policy pages name the developer | ☐ | ☐ |
| `FRONTEND_ORIGIN` | Not `http://localhost:5173` (set to the site URL or a safe value) | CORS | ☐ | ☐ |
| `MSG91_AUTH_KEY`, `MSG91_WHATSAPP_INTEGRATED_NUMBER`, `MSG91_WHATSAPP_TEMPLATE_NAME` (`memo_scheduled_task_update`) | Set | WhatsApp sending | ☐ | ☐ |
| `MSG91_INBOUND_SECRET` | **New random value** (rotate; old one leaked in a screenshot) | Webhook (RB-13) | ☐ | ☐ |
| `GOOGLE_CLIENT_IDS` | Includes the web client ID used by the app | Google sign-in | ☐ | ☐ |
| `WHATSAPP_UNLIMITED` | `true` (current decision) | Messaging | ☐ | ☐ |
| `REWARDS_ENABLED` | `false` | Rewards paused | ☐ | ☐ |
| Razorpay keys | Absent or test-only | Purchases off | ☐ | ☐ |
| `SELF_PING_URL` / `RENDER_EXTERNAL_URL` | Present (Render sets the latter) | Keep awake | ☐ | ☐ |

Variable names are read from `Backend/app/core/config.py`; check there if one doesn't match your dashboard.

After changing anything: Render redeploys; then open `/health/ready` and sign in on the app.
