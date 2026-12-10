"""Notification management and automated sentiment alert generation."""

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING

from app.database.connection import get_database


def create_notification_indexes():
    """Create indexes for fast per-user notification lookups."""
    notifications = get_database()["notifications"]
    notifications.create_index([("user_id", 1), ("created_at", DESCENDING)])
    notifications.create_index([("user_id", 1), ("is_read", 1)])


def _serialize_notification(doc: dict[str, Any]) -> dict[str, Any]:
    created_at = doc.get("created_at")
    return {
        "id": str(doc["_id"]),
        "type": doc.get("type", "info"),
        "title": doc.get("title", ""),
        "message": doc.get("message", ""),
        "analysis_id": str(doc["analysis_id"]) if doc.get("analysis_id") else None,
        "is_read": bool(doc.get("is_read", False)),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at or ""),
    }


def create_notification(
    user_id: ObjectId,
    notif_type: str,
    title: str,
    message: str,
    analysis_id: ObjectId | None = None,
) -> dict[str, Any]:
    database = get_database()
    now = datetime.now(timezone.utc)
    doc: dict[str, Any] = {
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "analysis_id": analysis_id,
        "is_read": False,
        "created_at": now,
    }
    res = database["notifications"].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_notification(doc)


def evaluate_analysis_alerts(
    user: dict[str, Any],
    analysis_doc: dict[str, Any],
) -> None:
    """Emit alerts based on user notification preferences and negative spike threshold."""
    prefs = user.get("preferences") or {}
    notif_prefs = prefs.get("notifications") or {}
    threshold = int(prefs.get("negativeThreshold", 15))

    neg_pct = int((analysis_doc.get("sentiment_breakdown") or {}).get("negative", 0))
    sentiment = analysis_doc.get("sentiment", "NEUTRAL")
    title = analysis_doc.get("title", "Analysis")
    analysis_id = analysis_doc.get("_id")
    user_id = user["_id"]

    if notif_prefs.get("negativeSpike", True) and (
        neg_pct >= threshold or sentiment == "NEGATIVE"
    ):
        create_notification(
            user_id=user_id,
            notif_type="negative_spike",
            title="Negative Sentiment Alert",
            message=(
                f'"{title}" recorded {neg_pct}% negative sentiment '
                f"(threshold: {threshold}%)."
            ),
            analysis_id=analysis_id,
        )

    if notif_prefs.get("reputationWarnings", True) and sentiment == "NEGATIVE" and neg_pct >= 50:
        create_notification(
            user_id=user_id,
            notif_type="reputation_warning",
            title="Reputation Risk Warning",
            message=(
                f'High negative concentration detected in "{title}". '
                "Review aspect breakdown and pain points."
            ),
            analysis_id=analysis_id,
        )

    if notif_prefs.get("aiInsights", True) and analysis_doc.get("type") == "multiple_comments":
        total = (analysis_doc.get("metrics") or {}).get("total_comments", 0)
        create_notification(
            user_id=user_id,
            notif_type="ai_insight",
            title="Batch Analysis Complete",
            message=f'Analyzed {total} comments for "{title}" ({sentiment}).',
            analysis_id=analysis_id,
        )


def list_user_notifications(user_id: ObjectId, limit: int = 25) -> dict[str, Any]:
    database = get_database()
    coll = database["notifications"]
    docs = list(coll.find({"user_id": user_id}).sort("created_at", DESCENDING).limit(limit))
    unread_count = coll.count_documents({"user_id": user_id, "is_read": False})
    return {
        "items": [_serialize_notification(doc) for doc in docs],
        "unread_count": unread_count,
    }


def mark_notification_read(user_id: ObjectId, notification_id: str) -> dict[str, Any]:
    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid notification ID.",
        )

    database = get_database()
    coll = database["notifications"]
    updated = coll.find_one_and_update(
        {"_id": ObjectId(notification_id), "user_id": user_id},
        {"$set": {"is_read": True}},
        return_document=True,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    return _serialize_notification(updated)


def mark_all_notifications_read(user_id: ObjectId) -> dict[str, Any]:
    database = get_database()
    res = database["notifications"].update_many(
        {"user_id": user_id, "is_read": False},
        {"$set": {"is_read": True}},
    )
    return {"updated_count": res.modified_count, "message": "All notifications marked as read."}
