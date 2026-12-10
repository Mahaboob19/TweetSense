"""FastAPI routes for user profile, security, and preferences."""

from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.schemas.user import (
    PasswordChangeSchema,
    PreferencesUpdateSchema,
    ProfileUpdateSchema,
)
from app.services.user_service import (
    change_user_password,
    get_user_preferences,
    serialize_user_profile,
    update_user_preferences,
    update_user_profile,
)

router = APIRouter(
    prefix="/api/v1/users",
    tags=["Users & Preferences"],
)


@router.get("/profile")
def get_profile(current_user: dict = Depends(get_current_user)):
    return serialize_user_profile(current_user)


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateSchema,
    current_user: dict = Depends(get_current_user),
):
    return update_user_profile(current_user, payload)


@router.put("/password")
def update_password(
    payload: PasswordChangeSchema,
    current_user: dict = Depends(get_current_user),
):
    return change_user_password(current_user, payload)


@router.get("/preferences")
def get_preferences(current_user: dict = Depends(get_current_user)):
    return get_user_preferences(current_user)


@router.put("/preferences")
def save_preferences(
    payload: PreferencesUpdateSchema,
    current_user: dict = Depends(get_current_user),
):
    return update_user_preferences(current_user, payload)
