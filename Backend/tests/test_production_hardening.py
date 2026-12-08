"""Production safety: no default secrets or admin credentials, codes never
logged in production, secrets masked in logs, docs hidden, webhook secret
checked in constant time (with rotation)."""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core import config, log_redaction, security
from app.main import docs_settings
from app.modules.auth import service as auth_service
from app.modules.auth.models import User, UserRole
from app.modules.whatsapp.service import token_matches

GOOD_SECRET = "x" * 48


@pytest.fixture
def safe_settings(monkeypatch):
    monkeypatch.setattr(config, "JWT_SECRET", GOOD_SECRET)
    monkeypatch.setattr(config, "VAULT_ENCRYPTION_KEYS", ["k"])
    monkeypatch.setattr(config, "RESEND_API_KEY", "re_test")
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "")


def test_safe_production_settings_pass(safe_settings):
    assert config.production_problems() == []
    config.validate_production_settings()


@pytest.mark.parametrize(
    "name,value,problem",
    [
        ("JWT_SECRET", "", "JWT_SECRET is not set"),
        ("JWT_SECRET", "change-this-super-secret-key-in-production", "old public default"),
        ("JWT_SECRET", "short", "shorter than 32"),
        ("VAULT_ENCRYPTION_KEYS", [], "VAULT_ENCRYPTION_KEYS"),
        ("RESEND_API_KEY", "", "no email provider"),
        ("ADMIN_PASSWORD", "Admin@123", "ADMIN_PASSWORD"),
        ("ADMIN_PASSWORD", "short", "ADMIN_PASSWORD is shorter"),
    ],
)
def test_unsafe_production_settings_stop_start_up(safe_settings, monkeypatch, name, value, problem):
    monkeypatch.setattr(config, name, value)
    monkeypatch.setattr(config, "SMTP_USER", "")
    monkeypatch.setattr(config, "BREVO_API_KEY", "")
    with pytest.raises(RuntimeError) as err:
        config.validate_production_settings()
    assert problem in str(err.value)
    assert GOOD_SECRET not in str(err.value)  # never prints values


def test_no_default_admin_credentials_in_code():
    assert config.ADMIN_PASSWORD != "Admin@123"
    assert config.JWT_SECRET != config.LEGACY_DEFAULT_JWT_SECRET


def _admins(db):
    return db.scalars(select(User).where(User.role == UserRole.ADMIN)).all()


def test_no_admin_is_created_without_explicit_credentials(db, monkeypatch):
    monkeypatch.setattr(config, "ADMIN_EMAIL", "")
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "")
    auth_service.seed_admin(db)
    assert _admins(db) == []
    monkeypatch.setattr(config, "ADMIN_EMAIL", "boss@example.com")
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "short")
    auth_service.seed_admin(db)
    assert _admins(db) == []
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "Admin@123")
    auth_service.seed_admin(db)
    assert _admins(db) == []


def test_admin_is_created_once_from_strong_credentials(db, monkeypatch):
    monkeypatch.setattr(config, "ADMIN_EMAIL", "Boss@Example.com")
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "a-long-strong-password")
    auth_service.seed_admin(db)
    (admin,) = _admins(db)
    assert admin.email == "boss@example.com"
    assert security.verify_password("a-long-strong-password", admin.password_hash)
    # A later start with another password never changes the existing account.
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "another-long-password")
    auth_service.seed_admin(db)
    db.refresh(admin)
    assert security.verify_password("a-long-strong-password", admin.password_hash)


def test_admins_still_on_the_old_default_password_are_reported(db, monkeypatch, caplog):
    monkeypatch.setattr(config, "ADMIN_EMAIL", "")
    old = User(
        email="old@example.com",
        password_hash=security.hash_password("Admin@123"),
        display_name="Old",
        role=UserRole.ADMIN,
        public_id="OLDADMIN1",
    )
    db.add(old)
    db.commit()
    assert [a.email for a in auth_service.admins_with_default_password(db)] == ["old@example.com"]
    with caplog.at_level("CRITICAL"):
        auth_service.seed_admin(db)
    assert "old default password" in caplog.text
    db.refresh(old)
    assert old.is_active  # reported only; nothing is changed automatically


def test_codes_are_never_printed_in_production(monkeypatch):
    import importlib

    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SMTP_DEBUG", "true")
    monkeypatch.setenv("JWT_SECRET", GOOD_SECRET)
    monkeypatch.setenv("VAULT_ENCRYPTION_KEYS", "k")
    monkeypatch.setenv("RESEND_API_KEY", "re_test")
    monkeypatch.setenv("ADMIN_PASSWORD", "")
    monkeypatch.setattr("dotenv.load_dotenv", lambda *a, **k: False)  # this test's environment only
    try:
        reloaded = importlib.reload(config)
        assert reloaded.IS_PRODUCTION and reloaded.SMTP_DEBUG is False and reloaded.EXPOSE_API_DOCS is False
    finally:
        monkeypatch.undo()
        importlib.reload(config)


def test_secrets_are_masked_in_logs():
    line = "POST /api/v1/whatsapp/inbound?token=abc123&x=1 HTTP/1.1"
    assert log_redaction.redact(line) == "POST /api/v1/whatsapp/inbound?token=***&x=1 HTTP/1.1"
    assert "s3cret" not in log_redaction.redact("/reset?code=s3cret")


def test_api_docs_are_hidden_when_disabled():
    hidden = TestClient(FastAPI(**docs_settings(False)))
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert hidden.get(path).status_code == 404
    assert TestClient(FastAPI(**docs_settings(True))).get("/openapi.json").status_code == 200


def test_webhook_secret_check():
    assert token_matches("new", ["new", "old"]) and token_matches("old", ["new", "old"])
    assert not token_matches("", ["new"]) and not token_matches("x", []) and not token_matches("NEW", ["new"])


def test_webhook_accepts_both_secrets_during_rotation(client, monkeypatch):
    from app.modules.whatsapp import router as wa_router

    monkeypatch.setattr(wa_router, "MSG91_INBOUND_SECRET", "newsecret,oldsecret")
    url = "/api/v1/whatsapp/inbound"
    assert client.post(f"{url}?token=oldsecret", json={}).json()["ok"] is True
    assert client.post(url, json={}, headers={"x-memo-token": "newsecret"}).json()["ok"] is True
    assert client.post(f"{url}?token=wrong", json={}).json()["ok"] is False


def test_whatsapp_sending_kill_switch(monkeypatch):
    """WHATSAPP_SENDING_ENABLED=false stops every outgoing WhatsApp message,
    even with MSG91 fully configured."""
    from app.integrations import msg91

    for name in ("MSG91_AUTH_KEY", "MSG91_WHATSAPP_INTEGRATED_NUMBER", "MSG91_WHATSAPP_TEMPLATE_NAME", "MSG91_WHATSAPP_NAMESPACE"):
        monkeypatch.setattr(msg91, name, "x")
    monkeypatch.setattr(msg91, "WHATSAPP_SENDING_ENABLED", True)
    assert msg91.is_configured()
    monkeypatch.setattr(msg91, "WHATSAPP_SENDING_ENABLED", False)
    assert not msg91.is_configured()
    assert msg91.send_whatsapp_text("+919876543210", "hi")[0] is False
