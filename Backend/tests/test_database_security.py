"""The database stays closed to Supabase's Data API (migration b7e1c3d9f4a2).

Every table in `public` must have row-level security on, and Supabase's API
roles (`anon`, `authenticated`) must hold no privileges on any table or
sequence, now or by default for tables made later. A migration that adds a
table must also run `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` for it.
"""

from sqlalchemy import text

from tests.conftest import engine

API_ROLES = ("anon", "authenticated")


def _rows(sql, **params):
    with engine.connect() as conn:
        return conn.execute(text(sql), params).all()


def test_every_public_table_has_row_level_security():
    tables = _rows("SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public'")
    assert tables, "no tables: is the test database migrated?"
    assert [name for name, rls in tables if not rls] == []


def test_api_roles_have_no_table_or_sequence_privileges():
    for role in API_ROLES:
        if not _rows("SELECT 1 FROM pg_roles WHERE rolname = :r", r=role):
            continue  # plain PostgreSQL (tests, local): the role doesn't exist
        granted = _rows(
            """
            SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'S')
              AND (has_table_privilege(:r, c.oid, 'SELECT,INSERT,UPDATE,DELETE')
                   OR (c.relkind = 'S' AND has_sequence_privilege(:r, c.oid, 'USAGE,SELECT,UPDATE')))
            """,
            r=role,
        )
        assert granted == [], f"{role} can reach: {granted}"


def test_api_roles_get_nothing_by_default_on_new_objects():
    for role in API_ROLES:
        leftovers = _rows(
            """
            SELECT d.defaclobjtype FROM pg_default_acl d
            JOIN pg_namespace n ON n.oid = d.defaclnamespace, unnest(d.defaclacl) acl
            WHERE n.nspname = 'public' AND acl::text LIKE :prefix
            """,
            prefix=f"{role}=%",
        )
        assert leftovers == [], f"{role} still gets new objects by default"


def test_migration_is_the_current_head():
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    heads = ScriptDirectory.from_config(Config("alembic.ini")).get_heads()
    applied = _rows("SELECT version_num FROM alembic_version")
    assert [v for (v,) in applied] == heads
