# Incident response

## Severity

| Level | Examples | React within |
|---|---|---|
| **Critical** | Data exposed (e.g. database readable publicly), accounts taken over, secrets leaked, all reminders failing | Immediately |
| **High** | Server down for everyone, sign-in broken, crash on start for many users | Same day |
| **Medium** | One feature broken (WhatsApp, weather, widgets), crash on some devices | A few days |

## Steps

1. **Contain.**
   - Leaked secret: rotate it at once (`JWT_SECRET` signs everyone out, which is fine; `MSG91_INBOUND_SECRET` in Render + MSG91; Supabase keys in Supabase). **Never rotate `VAULT_ENCRYPTION_KEYS` by replacing the old key**: add the new key first in the list and keep the old one, or Vault data becomes unreadable.
   - Data exposure: turn off the Supabase Data API, revoke grants, change the database password if it leaked.
   - Bad app release: **Halt rollout** in Play Console; fix forward with a higher version code.
   - Bad backend deploy: Render → Deploys → roll back to the previous deploy.
2. **Assess:** what data, which users, from when to when (Render logs, Supabase logs).
3. **Fix** the cause; add a test.
4. **Tell people** when users' personal data was affected: notify affected users and, where the law requires it, the authorities. (In India, the DPDP Act requires notifying the Data Protection Board and affected users of a personal data breach; GDPR has a 72-hour rule. **Get legal advice** on what applies to you.)
5. **Write down** what happened and what changed (a short note in `PROJECT.md` or a private incident log).

## Contacts to have ready (keep privately, not in Git)

Render account(s) login, Supabase login, MSG91 login, Google Play Console login, Google Cloud login, email provider login, domain/DNS (if added), and where the upload keystore and Vault key backups are.
