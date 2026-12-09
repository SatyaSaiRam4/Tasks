from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from app.core.deps import get_current_user
from app.modules.auth.models import User

from . import service

router = APIRouter(prefix="/news", tags=["news"])


class HeadlineOut(BaseModel):
    title: str
    url: str
    source: str
    lang: str
    published_at: datetime | None
    summary: str | None
    image: str | None


class NewsOut(BaseModel):
    items: list[HeadlineOut]
    updated_at: datetime | None


@router.get("", response_model=NewsOut)
def list_news(
    lang: Literal["te", "en", "all"] = Query("all"),
    _: User = Depends(get_current_user),  # signed-in people only, so the endpoint can't be used as a free feed proxy
):
    items, updated = service.headlines(lang)
    return NewsOut(
        items=[
            HeadlineOut(
                title=h.title,
                url=h.url,
                source=h.source,
                lang=h.lang,
                published_at=h.published_at,
                summary=h.summary,
                image=h.image,
            )
            for h in items
        ],
        updated_at=updated,
    )
