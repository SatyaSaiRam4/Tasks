# Production release

Status: **BLOCKED** until every P0 item in [../RELEASE_BLOCKERS.md](../RELEASE_BLOCKERS.md) is resolved and production access is granted.

## Go / no-go checks (all must be true)

- [ ] All P0 blockers closed and verified
- [ ] Backend deployed with the new policy pages; all URLs return 200 ([../03-legal-and-policies/public-policy-urls.md](../03-legal-and-policies/public-policy-urls.md))
- [ ] Render environment checklist ticked on both services ([../08-security/environment-checklist.md](../08-security/environment-checklist.md))
- [ ] Supabase locked down (RLS / Data API) and verified with the anon key
- [ ] MSG91 webhooks enabled, YES/STOP tested on production (or WhatsApp left out of the listing)
- [ ] Reviewer account checked the same day
- [ ] Closed test complete (12+ testers × 14 days) and production access granted
- [ ] AAB built from the final commit, version code higher than all previous uploads
- [ ] All App content sections show as complete in Play Console
- [ ] Store listing: icon, feature graphic, 4–8 screenshots, texts

## Release steps

1. Play Console → Test and release → **Production** → Create new release.
2. Add the AAB from the closed track (promote) or upload the new one.
3. Release notes: [release-notes.txt](release-notes.txt).
4. **Countries:** [countries-and-pricing.md](countries-and-pricing.md).
5. **Staged rollout:** start at 20%, watch Android vitals for 2–3 days, then 50% → 100%.
6. Review and **Send for review**. Typical review takes from hours to several days; new accounts can take longer (**MANUAL**: check the Publishing overview page).
7. With **Managed publishing** on, the release waits for you to press Publish after approval. Recommended for the first release.

## Rollback

Play can't roll back to an older version code. To undo a bad release:
1. **Halt the rollout** (Production → Manage → Halt rollout) to stop new installs of that version.
2. Fix, raise `versionCode`, build, upload, and roll out the fix.
3. Server-side problems: redeploy the previous backend commit on Render (Render → Deploys → Rollback). The app keeps working against an older backend only if no migration removed something it needs; migrations in Memo are forward-only, so test rollbacks before relying on them.

See also [../11-post-launch/incident-response.md](../11-post-launch/incident-response.md).
