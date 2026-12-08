from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core import rate_limit
from app.core.deps import get_current_user
from app.db.session import get_db
from app.modules.auth.models import User

from . import moderation, service
from .schemas import BlockedUserOut, MeOut, MyProfileOut, ProfileUpdate, PublicProfileOut, ReportIn, SettingsOut, SettingsUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=MeOut)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.me(db, current_user)


@router.patch("/me", response_model=MeOut)
def update_me(payload: ProfileUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.update_profile(db, current_user, payload.model_dump(exclude_unset=True))


@router.put("/me/photo", response_model=MeOut)
async def upload_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit.hit(f"photo-upload:{current_user.id}", limit=10, window_seconds=600)
    data = await file.read(service.MAX_PHOTO_BYTES + 1)
    return service.set_photo(db, current_user, data, (file.content_type or "").lower())


@router.delete("/me/photo", response_model=MeOut)
def delete_photo(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.delete_photo(db, current_user)


@router.get("/me/profile", response_model=MyProfileOut)
def my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.my_profile(db, current_user)


@router.get("/me/settings", response_model=SettingsOut)
def get_settings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.me(db, current_user).settings


@router.patch("/me/settings", response_model=SettingsOut)
def update_settings(payload: SettingsUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.update_settings(db, current_user, payload.model_dump(exclude_unset=True))


@router.post("/me/onboarding/complete", response_model=MeOut)
def complete_onboarding(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.complete_onboarding(db, current_user)


@router.post("/me/onboarding/reset", response_model=MeOut)
def reset_onboarding(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.reset_onboarding(db, current_user)


@router.get("/search", response_model=PublicProfileOut)
def search(
    public_id: str = Query(min_length=3, max_length=20),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit.hit(f"user-search:{current_user.id}", limit=20, window_seconds=60)
    return service.public_profile(db, public_id, current_user)


@router.get("/me/blocked", response_model=list[BlockedUserOut])
def blocked(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return moderation.blocked_list(db, current_user)


@router.post("/{public_id}/report", status_code=status.HTTP_204_NO_CONTENT)
def report(
    public_id: str,
    payload: ReportIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit.hit(f"report:{current_user.id}", limit=5, window_seconds=60)
    moderation.report(db, current_user, public_id, payload.reason, payload.note)


@router.post("/{public_id}/block", status_code=status.HTTP_204_NO_CONTENT)
def block(public_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rate_limit.hit(f"block:{current_user.id}", limit=30, window_seconds=60)
    moderation.block(db, current_user, public_id)


@router.delete("/{public_id}/block", status_code=status.HTTP_204_NO_CONTENT)
def unblock(public_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    moderation.unblock(db, current_user, public_id)


@router.get("/{public_id}/photo")
def get_photo(
    public_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data, mime = service.get_photo(db, public_id, current_user)
    # The URL carries a version, so a changed photo has a new URL.
    return Response(content=data, media_type=mime, headers={"Cache-Control": "private, max-age=86400"})
