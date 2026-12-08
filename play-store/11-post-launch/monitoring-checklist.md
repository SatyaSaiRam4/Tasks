# Monitoring checklist

Status: **NOT APPLICABLE** until launch; set up the monitor (item 4) before.

## Daily for the first 2 weeks, then weekly

| # | Check | Where | Healthy |
|---|---|---|---|
| 1 | Crash rate and ANR rate | Play Console → Quality → **Android vitals** | Below Google's bad-behaviour thresholds (user-perceived crash rate < 1.09%, ANR < 0.47%; **verify current values** in Play Console) |
| 2 | Ratings and reviews | Play Console → Ratings and reviews | Reply to every 1–3 star review within a few days |
| 3 | Pre-launch report for each new build | Quality → Pre-launch report | No crashes, no accessibility blockers you can't explain |
| 4 | Server up | UptimeRobot (free) on `https://tasks-wvlv.onrender.com/health/ready` and the Singapore one | Alerts by email when down. **Not set up yet** |
| 5 | Render logs | Render → service → Logs | No repeated 500s; reminder worker running |
| 6 | Render free hours | Render → Billing/usage | 750 h/month per account (one always-on service fits) |
| 7 | Database size | Supabase → Reports / Database | < 400 MB of the 500 MB free quota |
| 8 | Supabase egress | Supabase → Usage | < 5 GB/month on the free plan |
| 9 | WhatsApp health | `whatsapp_inbound_log` (last 7 days); MSG91 dashboard (quality rating, failed sends) | YES/STOP arriving; quality "High" |
| 10 | Email delivery | Email provider dashboard | Codes delivered, low bounce rate |
| 11 | Support inbox | Your support email | Answered within a few days |
| 12 | Policy status | Play Console → Policy status / Inbox | No warnings |

## Monthly

- Dependency advisories (`npm audit --omit=dev`, `pip-audit`).
- Test a database backup restore (once backups exist, RB-16).
- Check Google Play policy deadlines: [Policy Deadlines](https://support.google.com/googleplay/android-developer/answer/12253906) (target API level each August).
