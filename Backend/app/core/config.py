# config.py: Load environment variables using dotenv
import os

from dotenv import load_dotenv

# Load environment variables from .env file
# override=True ensures .env values take precedence over existing system
# env vars (e.g. the system-defined USER variable on Linux)
load_dotenv(override=True)


# ---------------------------------------------------------------------------
# Database credentials
# ---------------------------------------------------------------------------
DB_USER = os.getenv("USER")
DB_PASSWORD = os.getenv("PASSWORD")
DB_HOST = os.getenv("HOST")
DB_PORT = os.getenv("DB_PORT")
DB_NAME = os.getenv("DATABASE")


def validate_env_vars() -> None:
    missing = []
    for var in ["USER", "PASSWORD", "HOST", "DB_PORT", "DATABASE"]:
        if not os.getenv(var):
            missing.append(var)
    if missing:
        raise OSError(
            f"Missing required environment variables: {', '.join(missing)}"
        )


# Validate on import
validate_env_vars()

# Build the database URL from the individual credentials
DATABASE_URL = (
    f"postgresql+psycopg2://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?sslmode=require"
)


# ---------------------------------------------------------------------------
# Environment: "production" on Render (it sets RENDER=true), "development"
# elsewhere. APP_ENV overrides it. Production refuses unsafe settings at
# start-up (validate_production_settings, below).
# ---------------------------------------------------------------------------
APP_ENV = (os.getenv("APP_ENV") or ("production" if os.getenv("RENDER") else "development")).strip().lower()
IS_PRODUCTION = APP_ENV == "production"


# ---------------------------------------------------------------------------
# JWT / auth settings
# ---------------------------------------------------------------------------
# The value older versions used when JWT_SECRET was missing; never accepted in production.
LEGACY_DEFAULT_JWT_SECRET = "change-this-super-secret-key-in-production"
JWT_SECRET = os.getenv("JWT_SECRET", "").strip()
if not JWT_SECRET and not IS_PRODUCTION:
    # Development only: a random secret per run (sign-ins end when the server restarts).
    import secrets as _secrets

    JWT_SECRET = _secrets.token_urlsafe(48)
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "30"))


# ---------------------------------------------------------------------------
# SMTP / email settings (password-reset codes)
# ---------------------------------------------------------------------------
# SMTP_SERVER / SMTP_EMAIL are accepted as aliases of SMTP_HOST / SMTP_USER.
SMTP_HOST = (os.getenv("SMTP_HOST") or os.getenv("SMTP_SERVER") or "smtp.gmail.com").strip()
SMTP_PORT = int((os.getenv("SMTP_PORT") or "587").strip())
SMTP_USER = (os.getenv("SMTP_USER") or os.getenv("SMTP_EMAIL") or "").strip()
# Gmail App Passwords are displayed in 4-char groups for readability but must
# be used without spaces. Strip all whitespace to be safe.
SMTP_PASSWORD = "".join(os.getenv("SMTP_PASSWORD", "").split())
SMTP_FROM = (os.getenv("SMTP_FROM") or SMTP_USER or "no-reply@rememberly.app").strip()
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "Memo")

# Brevo (brevo.com) sends over HTTPS, so it works where SMTP ports are blocked
# (e.g. Render's free plan). The sender must be a sender verified in Brevo.
BREVO_API_KEY = os.getenv("BREVO_API_KEY", "").strip()
EMAIL_FROM = (os.getenv("EMAIL_FROM") or SMTP_FROM).strip()

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
RESEND_FROM = (os.getenv("RESEND_FROM") or "Memo <onboarding@resend.dev>").strip()

EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "auto").strip().lower()

# Google sign-in: the OAuth client ID(s) the app asks Google for tokens with
# (the "Web application" client ID; comma-separated if there are several).
# Empty turns Google sign-in off.
GOOGLE_CLIENT_IDS = [c.strip() for c in os.getenv("GOOGLE_CLIENT_IDS", "").split(",") if c.strip()]
# When true (development only), codes are printed to the console if no email
# provider is configured. Never in production: codes must not reach logs.
SMTP_DEBUG = os.getenv("SMTP_DEBUG", "false").lower() in ("1", "true", "yes") and not IS_PRODUCTION


# ---------------------------------------------------------------------------
# First admin account. Created on start-up only when both ADMIN_EMAIL and
# ADMIN_PASSWORD are set (in production the password must be at least
# ADMIN_PASSWORD_MIN_LENGTH characters); never overwrites an existing account.
# There are no default credentials.
# ---------------------------------------------------------------------------
ADMIN_NAME = os.getenv("ADMIN_NAME", "Admin")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
ADMIN_PASSWORD_MIN_LENGTH = 12
# Passwords older versions used by default; an admin still using one is reported at start-up.
LEGACY_DEFAULT_ADMIN_PASSWORDS = ("Admin@123",)


# ---------------------------------------------------------------------------
# Supabase Storage (reserved for future attachments/avatars)
# ---------------------------------------------------------------------------
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "attachments").strip()


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

# ---------------------------------------------------------------------------
# Redis (reserved for future background job / cache use)
# ---------------------------------------------------------------------------
REDIS_URL = os.getenv("REDIS_URL", "")  # e.g. redis://default:password@host:port

# ---------------------------------------------------------------------------
# MSG91 WhatsApp (optional reminder side-channel). Leave MSG91_AUTH_KEY blank
# to disable — reminders still work as local push notifications either way.
# ---------------------------------------------------------------------------
MSG91_AUTH_KEY = os.getenv("MSG91_AUTH_KEY", "").strip()
MSG91_WHATSAPP_INTEGRATED_NUMBER = os.getenv("MSG91_WHATSAPP_INTEGRATED_NUMBER", "").strip()
# Shared secret in the URL MSG91 forwards incoming WhatsApp messages to (number verification and STOP).
MSG91_INBOUND_SECRET = os.getenv("MSG91_INBOUND_SECRET", "").strip()
# May be comma-separated: during a rotation set "new,old", update both MSG91
# webhooks, then remove the old one. Every listed secret is accepted.
MSG91_WHATSAPP_TEMPLATE_NAME = os.getenv("MSG91_WHATSAPP_TEMPLATE_NAME", "").strip()
MSG91_WHATSAPP_NAMESPACE = os.getenv("MSG91_WHATSAPP_NAMESPACE", "").strip()
# Which approved template the reminder uses (see PROJECT.md, "Messages"):
#   "single"   one variable {{1}}: the whole reminder in one line (the
#              original template).
#   "detailed" three variables: {{1}} first name, {{2}} reminder, {{3}} date
#              and time.
#   "task_time" two variables: {{1}} the task (and its note), {{2}} date and
#              time (the memo_scheduled_task_update template).
# The number of variables must match the approved template exactly, or
# WhatsApp refuses every message ("number of localizable_params … does not
# match").
# Templates whose layout is known: their style is used whatever
# MSG91_WHATSAPP_TEMPLATE_STYLE says, so the number of values sent always
# matches the approved template (otherwise WhatsApp refuses every message with
# error 132000).
KNOWN_TEMPLATE_STYLES = {"memo_scheduled_task_update": "task_time"}


def template_style(template_name: str, configured: str) -> str:
    """The layout to fill: the known one for a known template, else MSG91_WHATSAPP_TEMPLATE_STYLE."""
    return KNOWN_TEMPLATE_STYLES.get(template_name.strip(), (configured or "single").strip().lower())


MSG91_WHATSAPP_TEMPLATE_STYLE = template_style(
    MSG91_WHATSAPP_TEMPLATE_NAME, os.getenv("MSG91_WHATSAPP_TEMPLATE_STYLE", "single")
)

# How often the reminder worker polls for due WhatsApp sends.
REMINDER_POLL_SECONDS = int(os.getenv("REMINDER_POLL_SECONDS", "20"))

# The server keeps itself awake: every SELF_PING_MINUTES it calls its own
# public address, so Render's free plan never puts it to sleep (a sleeping
# server misses MSG91's WhatsApp replies: the YES/STOP never arrives, and
# MSG91 pauses the webhook after failures). Render sets RENDER_EXTERNAL_URL
# itself; SELF_PING_URL overrides it, and an empty value turns this off.
SELF_PING_URL = os.getenv("SELF_PING_URL", os.getenv("RENDER_EXTERNAL_URL", "")).strip().rstrip("/")
SELF_PING_MINUTES = int(os.getenv("SELF_PING_MINUTES", "10"))

# WhatsApp reminders with no limit: no free allowance to use up and no plan
# needed (YES/STOP consent still applies to every number). On unless
# WHATSAPP_UNLIMITED=false, which brings back 3 free, then the paid plan.
WHATSAPP_UNLIMITED = os.getenv("WHATSAPP_UNLIMITED", "true").strip().lower() not in ("0", "false", "no")

# Kill switch for every outgoing WhatsApp message (reminders, YES requests,
# auto-replies). Set WHATSAPP_SENDING_ENABLED=false on Render to pause them,
# for example while the MSG91 inbound webhooks (which carry STOP) aren't
# working. Incoming YES/STOP are still recorded. Reminders that fall due while
# paused are closed as "WhatsApp not requested", so nothing old is sent late
# when sending resumes.
WHATSAPP_SENDING_ENABLED = os.getenv("WHATSAPP_SENDING_ENABLED", "true").strip().lower() not in ("0", "false", "no")

# Streak rewards for money (wallet points redeemed to a mobile number). Paused
# unless REWARDS_ENABLED=true: streaks, points and badges keep working, only
# redeeming is refused. Payouts already requested can still be settled by admins.
REWARDS_ENABLED = os.getenv("REWARDS_ENABLED", "false").strip().lower() in ("1", "true", "yes")

# ---------------------------------------------------------------------------
# Public pages (/privacy, /account/delete): the contact address they show.
# Use the same address as the developer contact on your app listing (APKPure, stores).
# ---------------------------------------------------------------------------
SUPPORT_EMAIL = os.getenv("SUPPORT_EMAIL", "").strip()
# The developer's name exactly as on the Google Play listing; the privacy policy
# and terms name it (Google Play requires the policy to name the developer).
DEVELOPER_NAME = os.getenv("DEVELOPER_NAME", "").strip()

# ---------------------------------------------------------------------------
# Database connections per server: kept warm, and extra under load. Two
# backends on the same database use twice as many; keep the total within
# the Supabase pooler's limit (Database settings -> Connection pooling).
# ---------------------------------------------------------------------------
DB_POOL_SIZE = int(os.getenv("DB_POOL_SIZE", "5"))
DB_MAX_OVERFLOW = int(os.getenv("DB_MAX_OVERFLOW", "10"))

# ---------------------------------------------------------------------------
# Razorpay (payments for the WhatsApp plan). Leave the keys blank and payments
# are simply off: the app says the plan can't be bought yet. RAZORPAY_MODE is
# "test" (keys start rzp_test_) or "live" (keys start rzp_live_); keys that
# don't match the mode are refused, so test keys never go live by accident and
# live keys never run in test. Never commit real values.
# ---------------------------------------------------------------------------
RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
RAZORPAY_WEBHOOK_SECRET = os.getenv("RAZORPAY_WEBHOOK_SECRET", "").strip()
RAZORPAY_MODE = os.getenv("RAZORPAY_MODE", "test").strip().lower()


# ---------------------------------------------------------------------------
# Vault encryption. Comma-separated Fernet keys: the first encrypts, all of
# them can decrypt (so keys can be rotated without re-encrypting at once).
# Generate one with:
#   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
# Losing every key means losing every Vault entry — back it up somewhere other
# than the database.
# ---------------------------------------------------------------------------
VAULT_ENCRYPTION_KEYS = [k.strip() for k in os.getenv("VAULT_ENCRYPTION_KEYS", "").split(",") if k.strip()]
# Upper bound on an unlocked Vault session, even with auto-lock set to "Never".
VAULT_SESSION_MAX_MINUTES = int(os.getenv("VAULT_SESSION_MAX_MINUTES", "720"))
VAULT_MAX_FAILED_ATTEMPTS = int(os.getenv("VAULT_MAX_FAILED_ATTEMPTS", "5"))
VAULT_LOCKOUT_MINUTES = int(os.getenv("VAULT_LOCKOUT_MINUTES", "5"))


# ---------------------------------------------------------------------------
# Streaks & Track completion bonus. The bonus is normalized by duration so a
# long perfect Track is worth more than a short one, and very short Tracks earn
# nothing (so the bonus can't be farmed with 1-day Tracks).
#   bonus = floor(duration_days * TRACK_BONUS_PER_DAY * difficulty)
#   difficulty = 1 + min(avg required actions per day - 1, TRACK_BONUS_DIFFICULTY_CAP) * TRACK_BONUS_DIFFICULTY_STEP
# ---------------------------------------------------------------------------
TRACK_BONUS_MIN_DAYS = int(os.getenv("TRACK_BONUS_MIN_DAYS", "7"))
TRACK_BONUS_PER_DAY = float(os.getenv("TRACK_BONUS_PER_DAY", "1.0"))
TRACK_BONUS_DIFFICULTY_STEP = float(os.getenv("TRACK_BONUS_DIFFICULTY_STEP", "0.1"))
TRACK_BONUS_DIFFICULTY_CAP = int(os.getenv("TRACK_BONUS_DIFFICULTY_CAP", "4"))
# Only perfect Tracks earn a bonus unless this is turned off, in which case a
# Track at or above TRACK_BONUS_MIN_COMPLETION earns a proportionally smaller one.
TRACK_BONUS_REQUIRE_PERFECT = os.getenv("TRACK_BONUS_REQUIRE_PERFECT", "true").lower() in ("1", "true", "yes")
TRACK_BONUS_MIN_COMPLETION = float(os.getenv("TRACK_BONUS_MIN_COMPLETION", "0.9"))

# How often the background job finalizes ended days for all users.
STREAK_FINALIZE_MINUTES = int(os.getenv("STREAK_FINALIZE_MINUTES", "15"))


# ---------------------------------------------------------------------------
# Daily cleanup (POST /api/v1/maintenance/cleanup), called by the GitHub
# Actions workflow in .github/workflows/daily-cleanup.yml. The caller must send
# this secret in the X-Cron-Secret header; with it unset the endpoint is off.
# Plans and tasks are deleted once their end date is over; reminders this many
# days after they were done (or their time passed). Of the Vault, only notes in
# the bin are removed (after VAULT_BIN_DAYS).
# ---------------------------------------------------------------------------
CRON_SECRET = os.getenv("CRON_SECRET", "").strip()
CLEANUP_AFTER_DAYS = int(os.getenv("CLEANUP_AFTER_DAYS", "7"))
# Vault notes in the bin are deleted for good this many days after deletion.
VAULT_BIN_DAYS = int(os.getenv("VAULT_BIN_DAYS", "30"))

# ---------------------------------------------------------------------------
# Voice assistant (POST /api/v1/assistant/parse). With GEMINI_API_KEY set the
# spoken text is understood by Google's Gemini API; without it (or when Gemini
# fails) a built-in rules parser is used. The key is sent only as a header and
# is never logged. Never commit a real value.
# ---------------------------------------------------------------------------
GEMINI_API_KEY: str | None = os.getenv("GEMINI_API_KEY", "").strip() or None
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "").strip() or "gemini-2.5-flash"

# Limits on what one account can create.
MAX_ACTIVE_PLANS = 10
MAX_TASKS_PER_PLAN = 15


# ---------------------------------------------------------------------------
# API documentation (/docs, /redoc, /openapi.json): off in production unless
# EXPOSE_API_DOCS=true.
# ---------------------------------------------------------------------------
EXPOSE_API_DOCS = os.getenv("EXPOSE_API_DOCS", "false").lower() in ("1", "true", "yes") or not IS_PRODUCTION

JWT_SECRET_MIN_LENGTH = 32


def production_problems() -> list[str]:
    """What's unsafe or missing for production (empty list = fine). Names only, never values."""
    problems = []
    if not JWT_SECRET:
        problems.append("JWT_SECRET is not set")
    elif JWT_SECRET == LEGACY_DEFAULT_JWT_SECRET:
        problems.append("JWT_SECRET is the old public default")
    elif len(JWT_SECRET) < JWT_SECRET_MIN_LENGTH:
        problems.append(f"JWT_SECRET is shorter than {JWT_SECRET_MIN_LENGTH} characters")
    if not VAULT_ENCRYPTION_KEYS:
        problems.append("VAULT_ENCRYPTION_KEYS is not set")
    if not (BREVO_API_KEY or RESEND_API_KEY or (SMTP_USER and SMTP_PASSWORD)):
        problems.append("no email provider is configured (BREVO_API_KEY, RESEND_API_KEY or SMTP_USER/SMTP_PASSWORD)")
    if ADMIN_PASSWORD and len(ADMIN_PASSWORD) < ADMIN_PASSWORD_MIN_LENGTH:
        problems.append(f"ADMIN_PASSWORD is shorter than {ADMIN_PASSWORD_MIN_LENGTH} characters")
    if ADMIN_PASSWORD in LEGACY_DEFAULT_ADMIN_PASSWORDS:
        problems.append("ADMIN_PASSWORD is the old public default")
    return problems


def validate_production_settings() -> None:
    """Stops a production start-up (and its migrations) on unsafe settings. On
    Render a failed deploy leaves the previous one running."""
    problems = production_problems()
    if problems:
        raise RuntimeError("Unsafe production configuration: " + "; ".join(problems))


if IS_PRODUCTION:
    validate_production_settings()
