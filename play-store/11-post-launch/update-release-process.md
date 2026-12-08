# Update release process

1. **Branch:** work on `man`; merge to `main` when ready (merging to `main` makes Render deploy the backend).
2. **Backend first** when the app needs new server features: deploy, check `/health/ready`, then release the app. Keep the backend compatible with the previous app version (users update slowly).
3. **Tests:** `cd Backend && myenv/bin/python -m pytest -q`; `cd MyApp && npx tsc --noEmit && npx eslint src __tests__ && npx jest`.
4. **Policy texts:** if data collection, retention, providers or features change, update `Backend/app/modules/pages/policies/*.md`, `play-store/05-app-content/data-safety.md` and `data-collection-inventory.md` in the same change, then the Play Console Data safety form.
5. **Version:** `versionCode` +1 (always), `versionName` when users should notice; update the Settings version text and [../09-release/version-history.md](../09-release/version-history.md).
6. **Build and verify** the AAB ([../09-release/build-instructions.md](../09-release/build-instructions.md)).
7. **Internal testing** → quick smoke test (sign in, reminder, alarm, Vault) → **Production** with a staged rollout (20% → 50% → 100%), watching Android vitals between steps.
8. **Release notes:** short, plain, what changed for users.
9. **Every August:** check the new target API level requirement and update `targetSdkVersion` in time.
