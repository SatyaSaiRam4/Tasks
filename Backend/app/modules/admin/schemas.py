from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.modules.auth.models import UserRole


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    display_name: str
    public_id: str
    role: UserRole
    is_active: bool
    created_at: datetime


class UserRoleUpdate(BaseModel):
    role: UserRole


class DashboardStats(BaseModel):
    total_users: int
    active_users: int
    admin_users: int
    total_tracks: int
    total_actions: int
    completions_today: int
    total_completions: int
    vault_entries: int  # a count only; admins never see Vault content
    avg_current_streak: float
    max_best_streak: int
    reminders_active: int
    whatsapp_sent: int
    whatsapp_failed: int
    whatsapp_pending: int


class AdminRedemptionOut(BaseModel):
    id: UUID
    user_email: str | None
    amount: int
    points: int
    phone: str
    status: str
    payout_reference: str | None
    note: str | None
    decided_by_email: str | None
    decided_at: datetime | None
    created_at: datetime


class PayoutPaidIn(BaseModel):
    # The UPI / bank transaction reference of the payout actually made.
    reference: str = Field(min_length=3, max_length=120)


class PayoutRejectIn(BaseModel):
    note: str = Field(min_length=3, max_length=255)


class AdminPaymentOut(BaseModel):
    id: UUID
    user_email: str | None
    purpose: str
    amount_paise: int
    currency: str
    mode: str
    status: str
    provider_order_id: str
    provider_payment_id: str | None
    failure_reason: str | None
    created_at: datetime
    paid_at: datetime | None


class AdminPlanOut(BaseModel):
    user_email: str | None
    free_used: int
    messages_total: int
    messages_used: int
    starts_at: datetime
    expires_at: datetime
    ended_at: datetime | None
    active: bool
    provider_order_id: str


class AdminReportOut(BaseModel):
    id: UUID
    reason: str
    note: str | None
    status: str
    action: str | None
    created_at: datetime
    resolved_at: datetime | None
    reported_name: str
    reporter_public_id: str | None
    user_id: UUID
    user_public_id: str | None
    user_display_name: str | None
    user_email: str | None
    user_avatar: str | None
    user_photo_url: str | None
    user_is_active: bool
    photo_hidden: bool
    public_locked: bool
    open_reports: int


class ReportResolveIn(BaseModel):
    action: str = Field(pattern="^(DISMISS|HIDE_PHOTO|RESET_NAME|MAKE_PRIVATE|LOCK_PUBLIC|DISABLE_ACCOUNT)$")


class RestrictionsIn(BaseModel):
    photo_hidden: bool | None = None
    public_locked: bool | None = None


class RestrictionsOut(BaseModel):
    photo_hidden: bool
    public_locked: bool
