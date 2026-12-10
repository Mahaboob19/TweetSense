"""FastAPI routes for user notifications and alerts."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.notification_service import (
    list_user_notifications,
    mark_all_notifications_read,
    mark_notification_read,
)

router = APIRouter(
    prefix="/api/v1/notifications",
    tags=["Notifications"],
)


@router.get("")
def get_notifications(
    limit: int = Query(default=25, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    return list_user_notifications(current_user["_id"], limit=limit)


@router.put("/{notification_id}/read")
def read_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    return mark_notification_read(current_user["_id"], notification_id)


@router.put("/read-all")
def read_all_notifications(current_user: dict = Depends(get_current_user)):
    return mark_all_notifications_read(current_user["_id"])
