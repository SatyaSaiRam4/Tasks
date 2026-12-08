# Memo – Google Play publishing kit

Everything needed to publish **Memo** (`com.memomelo.app`, version 2.1 / code 1) on Google Play: listing texts, graphics, policy documents, Play Console answers, reviewer access, testing, security and release guides.

**Start here:** [MASTER_CHECKLIST.md](MASTER_CHECKLIST.md) (status of every requirement) → [RELEASE_BLOCKERS.md](RELEASE_BLOCKERS.md) (what must be fixed first) → [10-play-console-guide/create-app.md](10-play-console-guide/create-app.md) (click-by-click).

**Current state (8 Dec 2026): not ready for publication.** The P0 blockers are listed in [RELEASE_BLOCKERS.md](RELEASE_BLOCKERS.md).

## Folders

| Folder | What's inside |
|---|---|
| [01-app-details](01-app-details/) | Package, version, category, developer information |
| [02-store-listing](02-store-listing/) | Title, short and full description (paste-ready `.txt`), support contact, promotional notes |
| [03-legal-and-policies](03-legal-and-policies/) | Privacy, terms, deletion, retention, community, WhatsApp consent, children, third parties, disclaimer, licenses, public URLs |
| [04-graphics](04-graphics/) | 512 icon, feature graphic, screenshot plan |
| [05-app-content](05-app-content/) | Answers for every App content section (Data safety, content rating, permissions…) |
| [06-reviewer-access](06-reviewer-access/) | Reviewer account setup and instructions (placeholders only, no credentials) |
| [07-testing](07-testing/) | Internal and closed testing, tester messages, test cases, production access answers |
| [08-security](08-security/) | Security findings, database lock-down, Render environment checklist, permissions |
| [09-release](09-release/) | Build, signing, release notes, versions, production release, countries |
| [10-play-console-guide](10-play-console-guide/) | The 25 Play Console steps in order, with the file to use for each |
| [11-post-launch](11-post-launch/) | Monitoring, support, updates, incidents |

## One source for the policy texts

The policy pages that users see are rendered from Markdown in **`Backend/app/modules/pages/policies/`** by the backend (`Backend/app/modules/pages/router.py`). The documents in `03-legal-and-policies/` point to those files and add evidence, decisions and status. Edit policy wording **only** in the backend files, so the website and these documents can't disagree.

## Older documents

[../PLAY_STORE.md](../PLAY_STORE.md) (first field list) and [../PLAY_STORE_READINESS_REPORT.md](../PLAY_STORE_READINESS_REPORT.md) (7 Dec audit) are kept as they were. This folder supersedes `PLAY_STORE.md` where they differ: the full description no longer advertises WhatsApp until it is verified, and the target audience is an open decision.

## Never put in this folder or Git

Passwords, the reviewer's credentials, the Vault test PIN, keystores, `keystore.properties`, `.env` files, API keys, AAB/APK files (ignored by `.gitignore`), or real users' data.
