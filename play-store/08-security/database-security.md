# Database security (Supabase)

Status: **BLOCKED** on RB-01 (critical). Needs your approval: it changes production.

## The problem

Supabase exposes tables in the `public` schema through its **Data API** (PostgREST) to anyone holding the project's public `anon` key, unless row-level security (RLS) blocks them. On 7 Dec 2026 a read-only check of production showed:

- `rowsecurity = false` on all 29 tables in `public`;
- 58 SELECT grants to the roles `anon` and `authenticated`.

If the Data API is on (Supabase's default) this means: users with password hashes, refresh-session hashes, Vault ciphertext, WhatsApp numbers and codes are readable without Memo's backend. Memo itself never uses the anon key; the backend connects as the database owner.

## The fix (proposed, not applied)

1. **Supabase dashboard (no code):** Project settings → **Data API** → turn it off, or remove `public` from "Exposed schemas". This is the fastest protection.
2. **Migration (code, after approval):** new file `Backend/alembic/versions/<rev>_lock_public_schema.py`:
   ```sql
   -- for every table in schema public:
   ALTER TABLE public.<table> ENABLE ROW LEVEL SECURITY;   -- no policies = no access for anon/authenticated
   REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
   REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
   ```
   The table owner (the backend's role) bypasses RLS because `FORCE ROW LEVEL SECURITY` isn't used, so the app keeps working. The migration must skip roles that don't exist (local Docker Postgres has no `anon` role).
3. Run backend tests; deploy (Render runs `alembic upgrade head` on start).

## Acceptance

- [ ] `SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND NOT c.relrowsecurity;` returns no rows
- [ ] `SELECT count(*) FROM information_schema.role_table_grants WHERE grantee IN ('anon','authenticated') AND table_schema='public';` returns 0
- [ ] `curl -s "https://<project>.supabase.co/rest/v1/users?select=id" -H "apikey: <anon key>"` returns an error or `[]`, never rows
- [ ] App works (sign in, reminders, Vault) after deployment

## Other database items

| Item | Status |
|---|---|
| Connection over TLS through the Supabase pooler | PASS (pooler host in config) |
| Region | `ap-south-1` (Mumbai), read from the local `.env`. **Verify** for production |
| Disk encryption at rest | Provided by Supabase per its documentation. **MANUAL VERIFICATION REQUIRED** |
| Backups | Free plan: no downloadable backups or point-in-time recovery. **Recommended:** a scheduled `pg_dump` to private storage (RB-16) |
| Size | ~13 MB of 500 MB free quota (7 Dec). Monitor monthly |
| Pausing | Supabase free projects pause after about a week without activity; Memo's traffic and self-ping keep it active. Monitor |
| Vault key | `VAULT_ENCRYPTION_KEYS` on Render. **Back it up offline**: without it, Vault data can't be decrypted |
