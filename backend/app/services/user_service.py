"""User profile, security, and preferences services."""

from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status

from app.core.security import hash_password, verify_password
from app.database.connection import get_database
from app.schemas.user import (
    PasswordChangeSchema,
    PreferencesUpdateSchema,
    ProfileUpdateSchema,
)

DEFAULT_PREFERENCES: dict[str, Any] = {
    "language": "en",
    "theme": "light",
    "negativeThreshold": 15,
    "notifications": {
        "brandMentions": True,
        "negativeSpike": True,
        "trendingTopics": True,
        "reputationWarnings": True,
        "aiInsights": True,
    },
}


def merge_preferences(stored: dict[str, Any] | None) -> dict[str, Any]:
    merged = deepcopy(DEFAULT_PREFERENCES)
    if not stored:
        return merged
    if stored.get("language") in {"en", "te", "hi", "kn"}:
        merged["language"] = stored["language"]
    if stored.get("theme") in {"light", "dark"}:
        merged["theme"] = stored["theme"]
    if isinstance(stored.get("negativeThreshold"), int):
        merged["negativeThreshold"] = max(1, min(100, stored["negativeThreshold"]))
    if isinstance(stored.get("notifications"), dict):
        for key in merged["notifications"]:
            if key in stored["notifications"]:
                merged["notifications"][key] = bool(stored["notifications"][key])
    return merged


def serialize_user_profile(user: dict[str, Any]) -> dict[str, Any]:
    profile: dict[str, Any] = {
        "id": str(user["_id"]),
        "account_type": user["account_type"],
        "full_name": user["full_name"],
        "email": user["email"],
        "preferences": merge_preferences(user.get("preferences")),
    }
    if user.get("account_type") == "personal":
        profile["username"] = user.get("username")
    else:
        profile["company_name"] = user.get("company_name")
        profile["industry"] = user.get("industry")
        profile["contact_number"] = user.get("contact_number")
    return profile


def update_user_profile(user: dict[str, Any], payload: ProfileUpdateSchema) -> dict[str, Any]:
    database = get_database()
    updates: dict[str, Any] = {
        "full_name": payload.full_name,
        "updated_at": datetime.now(timezone.utc),
    }

    if user.get("account_type") == "business":
        if payload.company_name is not None:
            updates["company_name"] = payload.company_name
        if payload.industry is not None:
            updates["industry"] = payload.industry
        if payload.contact_number is not None or payload.contact_number is None:
            updates["contact_number"] = payload.contact_number

    updated = database["users"].find_one_and_update(
        {"_id": user["_id"]},
        {"$set": updates},
        return_document=True,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    return {
        "message": "Profile updated successfully.",
        "user": serialize_user_profile(updated),
    }


def change_user_password(user: dict[str, Any], payload: PasswordChangeSchema) -> dict[str, str]:
    if not verify_password(payload.current_password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    database = get_database()
    database["users"].update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {"message": "Password updated successfully."}


def get_user_preferences(user: dict[str, Any]) -> dict[str, Any]:
    return merge_preferences(user.get("preferences"))


def update_user_preferences(user: dict[str, Any], payload: PreferencesUpdateSchema) -> dict[str, Any]:
    database = get_database()
    prefs_dict = payload.model_dump()
    database["users"].update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "preferences": prefs_dict,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {
        "message": "Preferences saved successfully.",
        "preferences": prefs_dict,
    }
