# Countries and pricing

Status: **OWNER APPROVAL REQUIRED.**

| Setting | Recommendation | Why |
|---|---|---|
| Price | **Free** (can't be changed to paid later) | No paid features in this build |
| In-app products / subscriptions | None | Purchases off; if added later they must use Google Play Billing |
| Countries for the closed test | Where your testers are (e.g. India) | Testers outside the chosen countries can't install |
| Countries for production | **Start with India** (or the countries you can support), add more later | The database is in Mumbai (`ap-south-1`, verify in Supabase); check both Render services' regions in the dashboard; WhatsApp sending uses an Indian provider (MSG91) and +91 numbers were tested; support capacity |
| Countries to avoid without legal review | EU/EEA and UK (GDPR: needs a lawful basis statement, data transfer terms and a representative check), US states with teen-privacy laws if teens are included | The privacy policy is written to be accurate, but it hasn't been reviewed against GDPR specifically |

Changing countries later is easy (Production → Countries/regions). Removing a country hides the app there for new users.
