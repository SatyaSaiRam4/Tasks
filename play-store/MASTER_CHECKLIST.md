# Master checklist – Memo on Google Play

Last updated: 8 December 2026. **Memo is not ready for publication**: see [RELEASE_BLOCKERS.md](RELEASE_BLOCKERS.md).

Statuses: **COMPLETE** · **IN PROGRESS** · **MISSING** · **MANUAL ACTION REQUIRED** · **OWNER APPROVAL REQUIRED** · **NOT APPLICABLE** · **BLOCKED**
"Mandatory" = Google requires it for this app; "Conditional" = required only in some cases; "Optional" = recommended.

## App setup and listing

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| App details (package, version, category) | Mandatory | COMPLETE | [01-app-details/app-information.md](01-app-details/app-information.md) | No | Enter in Console | — | Read from `build.gradle` |
| Developer name / account type | Mandatory | MANUAL ACTION REQUIRED | [01-app-details/developer-information.md](01-app-details/developer-information.md) | No | Fill in; set `DEVELOPER_NAME` on Render | — | — |
| Category and tags | Mandatory (category) | COMPLETE | [01-app-details/app-category-and-tags.md](01-app-details/app-category-and-tags.md) | No | Choose in Console | — | — |
| Title (≤ 30) | Mandatory | COMPLETE | [02-store-listing/app-title.txt](02-store-listing/app-title.txt) | No | Paste | — | 25 characters |
| Short description (≤ 80) | Mandatory | COMPLETE | [02-store-listing/short-description.txt](02-store-listing/short-description.txt) | No | Paste | — | 78 characters |
| Full description (≤ 4000) | Mandatory | COMPLETE | [02-store-listing/full-description.txt](02-store-listing/full-description.txt) | No | Paste | WhatsApp add-on waits for RB-04 | 1,496 characters |
| Support email | Mandatory | MANUAL ACTION REQUIRED | [02-store-listing/support-contact.md](02-store-listing/support-contact.md) | No | Confirm `SUPPORT_EMAIL` | — | — |
| App icon 512 × 512 | Mandatory | COMPLETE | [04-graphics/app-icon/icon-512x512.png](04-graphics/app-icon/icon-512x512.png) | No | Upload | — | 512×512 RGBA PNG, 100 KB |
| Feature graphic 1024 × 500 | Mandatory | OWNER APPROVAL REQUIRED | [04-graphics/feature-graphic/feature-1024x500.png](04-graphics/feature-graphic/feature-1024x500.png) | No | Approve design, upload | — | 1024×500 RGB PNG, 64 KB |
| Phone screenshots (2–8) | Mandatory | MISSING | [04-graphics/asset-checklist.md](04-graphics/asset-checklist.md) | No (temporary `env.ts` switch for capture) | Capture | Demo data | — |
| Tablet screenshots, video | Optional | NOT APPLICABLE | [04-graphics/asset-checklist.md](04-graphics/asset-checklist.md) | No | — | — | — |

## Legal and policies

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Privacy policy (public URL, names developer) | Mandatory | IN PROGRESS | [03-legal-and-policies/privacy-policy.md](03-legal-and-policies/privacy-policy.md) | Done locally | Deploy; `DEVELOPER_NAME` | RB-09 | `tests/test_policy_pages.py`, `tests/test_account_deletion.py` |
| Account deletion (in app + web) | Mandatory | COMPLETE (improved text IN PROGRESS) | [03-legal-and-policies/account-deletion-policy.md](03-legal-and-policies/account-deletion-policy.md) | Done locally | Deploy | RB-09 | Live `/account/delete`; deletion tests |
| Terms of use | Optional (recommended) | IN PROGRESS | [03-legal-and-policies/terms-and-conditions.md](03-legal-and-policies/terms-and-conditions.md) | Done locally | Approve legal choices; deploy | RB-09, RB-12 | Page tests |
| Data retention | Conditional (privacy policy must cover retention) | IN PROGRESS | [03-legal-and-policies/data-retention-policy.md](03-legal-and-policies/data-retention-policy.md) | Done locally | Deploy; decide limits for WhatsApp consent records | RB-09 | `maintenance/service.py` |
| Community guidelines / acceptable use | Conditional (UGC) | IN PROGRESS | [03-legal-and-policies/community-guidelines.md](03-legal-and-policies/community-guidelines.md), [03-legal-and-policies/acceptable-use-policy.md](03-legal-and-policies/acceptable-use-policy.md) | Done locally | Deploy | RB-10 | Page tests |
| WhatsApp consent policy | Conditional (WhatsApp feature) | IN PROGRESS | [03-legal-and-policies/whatsapp-consent-policy.md](03-legal-and-policies/whatsapp-consent-policy.md) | Done locally | Deploy | RB-04 | Matches `whatsapp/service.py` |
| Children's privacy / audience | Mandatory (decision) | OWNER APPROVAL REQUIRED | [03-legal-and-policies/children-privacy.md](03-legal-and-policies/children-privacy.md) | Text only | Decide 13+ or 18+ | — | — |
| Third-party services | Conditional (Data safety accuracy) | COMPLETE | [03-legal-and-policies/third-party-services.md](03-legal-and-policies/third-party-services.md) | No | Check provider links/terms | — | `Backend/app/integrations/*` |
| Disclaimer | Optional | IN PROGRESS | [03-legal-and-policies/disclaimer.md](03-legal-and-policies/disclaimer.md) | Done locally | Deploy | RB-09 | In `/terms` |
| Open-source notices | Conditional (license terms) | IN PROGRESS | [03-legal-and-policies/open-source-licenses.md](03-legal-and-policies/open-source-licenses.md) | Done locally | Deploy | RB-09 | From `node_modules` metadata |
| Public URLs | Mandatory (privacy, deletion) | IN PROGRESS | [03-legal-and-policies/public-policy-urls.md](03-legal-and-policies/public-policy-urls.md) | Done locally | Deploy and curl-check | RB-09 | — |
| Legal links in the app | Mandatory (privacy in app) | IN PROGRESS | [03-legal-and-policies/privacy-policy.md](03-legal-and-policies/privacy-policy.md) | Done locally (Settings → Legal & support; sign-up/sign-in notice) | Rebuild AAB | RB-09 | `tsc`, ESLint, Jest pass |

## App content declarations

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Privacy policy | Mandatory | IN PROGRESS | [05-app-content/privacy-policy-declaration.md](05-app-content/privacy-policy-declaration.md) | No | Enter URL | RB-09 | — |
| App access | Mandatory | BLOCKED | [05-app-content/app-access.md](05-app-content/app-access.md) | No | Create reviewer account | RB-06 | — |
| Ads | Mandatory | COMPLETE | [05-app-content/ads-declaration.md](05-app-content/ads-declaration.md) | No | Answer "No" | — | No ad SDK / AD_ID |
| Content rating | Mandatory | IN PROGRESS | [05-app-content/content-rating.md](05-app-content/content-rating.md) | No | Fill questionnaire | — | Rating issued by IARC |
| Target audience | Mandatory | OWNER APPROVAL REQUIRED | [05-app-content/target-audience.md](05-app-content/target-audience.md) | Text only | Decide | RB-12 | — |
| Data safety | Mandatory | IN PROGRESS | [05-app-content/data-safety.md](05-app-content/data-safety.md) | No | Decide location "shared"; check SDK Index | — | [05-app-content/data-collection-inventory.md](05-app-content/data-collection-inventory.md) |
| Account deletion URL | Mandatory | COMPLETE | [05-app-content/account-deletion.md](05-app-content/account-deletion.md) | No | Enter URL | — | Live page |
| Government apps | Mandatory | COMPLETE | [05-app-content/government-apps.md](05-app-content/government-apps.md) | No | Answer "No" | — | — |
| Financial features | Mandatory | COMPLETE | [05-app-content/financial-features.md](05-app-content/financial-features.md) | No | Answer "none" | RB-15 | Flags in app and server |
| Health apps | Mandatory | COMPLETE | [05-app-content/health-features.md](05-app-content/health-features.md) | No | Answer "No" | — | Manifest |
| Advertising ID | Mandatory | COMPLETE | [05-app-content/advertising-id.md](05-app-content/advertising-id.md) | No | Answer "No" | — | `grep AD_ID` = 0 |
| User-generated content | Conditional | OWNER APPROVAL REQUIRED | [05-app-content/user-generated-content.md](05-app-content/user-generated-content.md) | Yes (options A/B) | Decide | RB-10 | — |
| Sensitive permissions | Conditional | COMPLETE | [05-app-content/permissions-declaration.md](05-app-content/permissions-declaration.md) | No | — | — | Release manifest |
| Full-screen intent | Conditional (applies) | IN PROGRESS | [05-app-content/full-screen-intent.md](05-app-content/full-screen-intent.md) | Recommended (RB-11) | Declare "Alarm" | First upload | — |
| Exact alarms | Conditional | NOT APPLICABLE | [05-app-content/exact-alarm.md](05-app-content/exact-alarm.md) | No | — | — | No `USE_EXACT_ALARM` |
| Foreground services | Conditional | NOT APPLICABLE | [05-app-content/foreground-services.md](05-app-content/foreground-services.md) | No | — | — | No FGS types |

## Reviewer access and testing

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Reviewer account | Mandatory | MISSING | [06-reviewer-access/reviewer-account-setup.md](06-reviewer-access/reviewer-account-setup.md) | No | Create (production) | — | — |
| Reviewer instructions | Mandatory | IN PROGRESS | [06-reviewer-access/reviewer-instructions.md](06-reviewer-access/reviewer-instructions.md) | No | Fill placeholders in Console | RB-06 | — |
| Feature access guide | Optional | COMPLETE | [06-reviewer-access/feature-access-guide.md](06-reviewer-access/feature-access-guide.md) | No | — | — | Tab names from `RootNavigator.tsx` |
| Internal testing | Mandatory (practically) | MISSING | [07-testing/internal-testing.md](07-testing/internal-testing.md) | No | Upload, test | RB-09 | — |
| Closed testing 12 × 14 | Mandatory (personal accounts) | MISSING | [07-testing/closed-testing.md](07-testing/closed-testing.md) | No | Recruit | Internal testing | — |
| Tester materials, feedback | Mandatory (for production answers) | COMPLETE (templates) | [07-testing/tester-instructions.md](07-testing/tester-instructions.md), [07-testing/test-feedback.md](07-testing/test-feedback.md) | No | Use | — | — |
| Manual test cases | Mandatory (quality) | MISSING (not run) | [07-testing/manual-test-cases.md](07-testing/manual-test-cases.md) | No | Run | Play build | — |
| Device compatibility | Optional (recommended) | MISSING | [07-testing/device-compatibility.md](07-testing/device-compatibility.md) | No | Run | Play build | — |
| Production access answers | Mandatory | BLOCKED | [07-testing/production-access-answers.md](07-testing/production-access-answers.md) | No | Answer with real data | Closed test | — |

## Security

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Database not publicly readable | Mandatory | BLOCKED | [08-security/database-security.md](08-security/database-security.md) | Yes (migration) | Supabase + approval | — | 7 Dec read-only query |
| Production secrets set | Mandatory | MANUAL ACTION REQUIRED | [08-security/environment-checklist.md](08-security/environment-checklist.md) | Recommended (fail-fast) | Render (both) | — | — |
| Security findings | Mandatory (P0 items) | IN PROGRESS | [08-security/security-audit.md](08-security/security-audit.md), [08-security/security-fixes-checklist.md](08-security/security-fixes-checklist.md) | Yes | Approvals | — | — |
| Permissions audit | Mandatory | COMPLETE | [08-security/permissions-audit.md](08-security/permissions-audit.md) | No | Re-check after rebuild | — | Release manifest 7 Dec |

## Release

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Release AAB (signed, API 36, 64-bit, 16 KB) | Mandatory | IN PROGRESS (rebuild needed) | [09-release/build-instructions.md](09-release/build-instructions.md) | No | Rebuild after commit | RB-09 | 7 Dec build succeeded |
| Upload key backup, Play App Signing | Mandatory | MANUAL ACTION REQUIRED | [09-release/signing-checklist.md](09-release/signing-checklist.md) | No | Back up; enrol | — | — |
| Google Sign-In for Play signing key | Mandatory (feature) | BLOCKED | [10-play-console-guide/app-signing.md](10-play-console-guide/app-signing.md) | No | Google Cloud | First upload | — |
| Release notes | Mandatory | COMPLETE | [09-release/release-notes.txt](09-release/release-notes.txt) | No | Paste | — | 175 of 500 characters |
| Version history | Optional | COMPLETE | [09-release/version-history.md](09-release/version-history.md) | No | Update per upload | — | — |
| Countries and pricing | Mandatory | OWNER APPROVAL REQUIRED | [09-release/countries-and-pricing.md](09-release/countries-and-pricing.md) | No | Decide | — | — |
| Production release and rollback plan | Mandatory | BLOCKED | [09-release/production-release.md](09-release/production-release.md) | No | — | All P0 | — |
| Artifacts not in Git | Mandatory | COMPLETE | [09-release/artifacts/README.md](09-release/artifacts/README.md) | `.gitignore` updated | — | — | `git check-ignore` |

## Play Console walkthrough and post-launch

| Requirement | Mandatory | Status | File | Code change | Manual action | Depends on | Verification evidence |
|---|---|---|---|---|---|---|---|
| Steps 1–25 | Mandatory | COMPLETE (guide) | [10-play-console-guide/create-app.md](10-play-console-guide/create-app.md), [store-listing](10-play-console-guide/store-listing.md), [app-content](10-play-console-guide/app-content.md), [app-signing](10-play-console-guide/app-signing.md), [upload-aab](10-play-console-guide/upload-aab.md), [production-access](10-play-console-guide/production-access.md), [publish-app](10-play-console-guide/publish-app.md) | No | Follow | — | — |
| Monitoring | Optional (recommended) | MISSING (uptime monitor) | [11-post-launch/monitoring-checklist.md](11-post-launch/monitoring-checklist.md) | No | Set up UptimeRobot | — | — |
| Support, updates, incidents | Optional (recommended) | COMPLETE | [11-post-launch/user-support.md](11-post-launch/user-support.md), [11-post-launch/update-release-process.md](11-post-launch/update-release-process.md), [11-post-launch/incident-response.md](11-post-launch/incident-response.md) | No | — | — | — |
