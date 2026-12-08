"""Lock the public schema: row-level security on every table, no access for
Supabase's API roles.

Memo's phone app talks only to the FastAPI backend; nothing uses Supabase's
Data API (PostgREST). But Supabase grants its API roles `anon` and
`authenticated` access to new tables in `public` by default, and with RLS off
anyone holding the project's anon key could read every table through
https://<project>.supabase.co/rest/v1/. This migration:

1. stops (changing nothing) unless the role running it owns every table in
   `public` or bypasses RLS: the backend connects as that same role, and
   owners aren't subject to RLS (FORCE isn't used), so the backend keeps full
   access while everyone else gets none;
2. enables row-level security on every table in `public`, with no policies;
3. revokes all table, sequence and function privileges from `anon` and
   `authenticated` (where those roles exist: plain PostgreSQL has neither);
4. removes their default privileges, so tables created by later migrations
   aren't granted to them either (for the migrating role, and for
   `supabase_admin` where allowed).

Later migrations that add tables must enable RLS on them;
tests/test_database_security.py fails otherwise.

Revision ID: b7e1c3d9f4a2
Revises: a1d5c9e3f7b2
Create Date: 2026-12-08 10:00:00
"""

from alembic import op

revision = "b7e1c3d9f4a2"
down_revision = "a1d5c9e3f7b2"
branch_labels = None
depends_on = None

API_ROLES = ("anon", "authenticated")


def upgrade() -> None:
    op.execute(
        """
DO $$
DECLARE
  t record;
  not_owned text;
  exempt boolean;
BEGIN
  SELECT rolsuper OR rolbypassrls INTO exempt FROM pg_roles WHERE rolname = current_user;
  SELECT string_agg(tablename, ', ') INTO not_owned
    FROM pg_tables WHERE schemaname = 'public' AND tableowner <> current_user;
  IF not_owned IS NOT NULL AND NOT exempt THEN
    RAISE EXCEPTION 'Not enabling RLS: % does not own these tables and would be locked out: %',
      current_user, not_owned;
  END IF;

  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
"""
    )
    for role in API_ROLES:
        op.execute(
            f"""
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '{role}') THEN
    RETURN;
  END IF;
  REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {role};
  REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM {role};
  REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM {role};
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM {role};
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM {role};
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM {role};
  BEGIN
    -- Supabase also grants by default for tables created by supabase_admin.
    ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON TABLES FROM {role};
    ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON SEQUENCES FROM {role};
    ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM {role};
  EXCEPTION WHEN insufficient_privilege OR undefined_object THEN
    RAISE NOTICE 'Default privileges of supabase_admin left as they are (not allowed or no such role)';
  END;
END $$;
"""
        )


def downgrade() -> None:
    # Turns RLS off again but deliberately does NOT grant anything back to the
    # API roles: re-opening the database to the anon key is never wanted.
    op.execute(
        """
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables
           WHERE schemaname = 'public' AND rowsecurity AND tableowner = current_user LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
"""
    )
