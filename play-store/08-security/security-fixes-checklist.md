# Security fixes checklist

Status: **IN PROGRESS.** Nothing here is implemented yet; each code item needs your approval first. Order = priority.

| # | Fix | Type | Files | Done when | Approved | Done |
|---|---|---|---|---|---|---|
| 1 | Turn off the Supabase Data API (or un-expose `public`) | Dashboard | — | REST call with anon key fails | ☐ | ☐ |
| 2 | RLS on + revoke `anon`/`authenticated` (migration) | Code + deploy | `Backend/alembic/versions/<new>.py` | Queries in [database-security.md](database-security.md) pass | ☐ | ☐ |
| 3 | Confirm `JWT_SECRET`, `ADMIN_PASSWORD`, `ADMIN_EMAIL` on both services | Render | — | [environment-checklist.md](environment-checklist.md) ticked; default admin login fails | ☐ | ☐ |
| 4 | Fail fast in production on a missing/default `JWT_SECRET` or missing `VAULT_ENCRYPTION_KEYS`; don't seed an admin without `ADMIN_PASSWORD`; default `SMTP_DEBUG` to false | Code | `Backend/app/core/config.py`, `Backend/app/modules/auth/service.py` | Server refuses to start without them (tests updated) | ☐ | ☐ |
| 5 | Rotate `MSG91_INBOUND_SECRET`; prefer the `x-memo-token` header | Render + MSG91 | — | Old token logged as wrong; new works | ☐ | ☐ |
| 6 | Enable both MSG91 webhooks | MSG91 | — | A real YES turns green | ☐ | ☐ |
| 7 | Back up `VAULT_ENCRYPTION_KEYS` and the upload keystore offline; schedule `pg_dump` | Ops | — | Restore tested once | ☐ | ☐ |
| 8 | Hide `/docs`, `/openapi.json` in production | Code | `Backend/app/main.py` | 404 in production | ☐ | ☐ |
| 9 | Report/block for public profiles (or limit profiles) | Code | `Backend/app/modules/users/`, `MyApp/src/modules/discover/` | Decision made and implemented | ☐ | ☐ |
| 10 | Full-screen alarm permission check | Code | `MyApp/src/notifications/index.ts`, `ReminderEditorScreen.tsx` | User told when access is off | ☐ | ☐ |
| 11 | Tokens to Keystore-backed storage | Code + new dependency | `MyApp/src/utils/storage.ts` | Tokens not in AsyncStorage | ☐ | ☐ |
| 12 | `pip-audit` for the backend; update RN tooling advisories | Dependencies | `Backend/requirements.txt`, `MyApp/package.json` | No high/critical in shipped code | ☐ | ☐ |
| 13 | Enable R8 for release | Build | `MyApp/android/app/build.gradle` | Release tested with R8 | ☐ | ☐ |

## Before every commit

```bash
git status --short
git diff --cached --name-only | grep -Ei '\.env|keystore|\.jks|\.aab|\.apk|secret|credential' && echo "STOP: sensitive file staged"
```
