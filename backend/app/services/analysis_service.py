"""Service layer for storing, querying, exporting, and deleting analyses."""

from __future__ import annotations

import csv
import io
import re
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING

from app.database.connection import get_database
from app.services.business_service import ingest_analysis_into_brand_records
from app.services.notification_service import evaluate_analysis_alerts
from app.services.sentiment_engine import (
    analyze_long_post,
    analyze_multiple_comments,
    analyze_single_post,
    parse_csv_or_text_comments,
)


def create_analysis_indexes():
    """Create MongoDB indexes for user-scoped analysis queries."""
    analyses = get_database()["analyses"]
    analyses.create_index([("user_id", 1), ("created_at", DESCENDING)])
    analyses.create_index([("user_id", 1), ("sentiment", 1)])
    analyses.create_index([("user_id", 1), ("type", 1)])
    analyses.create_index([("user_id", 1), ("date", 1)])


def serialize_analysis(doc: dict[str, Any], include_details: bool = True) -> dict[str, Any]:
    created_at = doc.get("created_at")
    created_iso = created_at.isoformat() if isinstance(created_at, datetime) else str(created_at or "")

    payload: dict[str, Any] = {
        "id": str(doc["_id"]),
        "title": doc.get("title", "Untitled Analysis"),
        "type": doc.get("type", "single_post"),
        "source": doc.get("source", "Manual Submission"),
        "content": doc.get("content", ""),
        "sentiment": doc.get("sentiment", "NEUTRAL"),
        "polarity": doc.get("polarity", 0.0),
        "confidence": doc.get("confidence", 0.0),
        "sentiment_breakdown": doc.get("sentiment_breakdown", {}),
        "emotions": doc.get("emotions", []),
        "dominant_emotion": doc.get("dominant_emotion", "Other"),
        "summary": doc.get("summary", ""),
        "metrics": doc.get("metrics", {}),
        "date": doc.get("date", ""),
        "time": doc.get("time", ""),
        "created_at": created_iso,
    }

    if include_details:
        payload["aspects"] = doc.get("aspects", [])
        payload["keywords"] = doc.get("keywords", [])
        payload["opinion_xray"] = doc.get("opinion_xray", [])
        payload["paragraphs"] = doc.get("paragraphs", [])
        payload["comments"] = doc.get("comments", [])

    return payload


def _persist_analysis(
    user: dict[str, Any],
    result: dict[str, Any],
    include_in_brand_analytics: bool = False,
    brand_name: str | None = None,
) -> dict[str, Any]:
    database = get_database()
    now = datetime.now(timezone.utc)

    doc: dict[str, Any] = {
        **result,
        "user_id": user["_id"],
        "date": now.strftime("%Y-%m-%d"),
        "time": now.strftime("%I:%M %p").lstrip("0"),
        "created_at": now,
        "updated_at": now,
    }

    insert_res = database["analyses"].insert_one(doc)
    doc["_id"] = insert_res.inserted_id

    # Ingest into brand monitoring if requested by business user
    if include_in_brand_analytics and user.get("account_type") == "business":
        try:
            ingest_analysis_into_brand_records(user, doc, brand_name=brand_name)
        except Exception:
            pass

    # Evaluate automated alerts without failing analysis save
    try:
        evaluate_analysis_alerts(user, doc)
    except Exception:
        pass

    return serialize_analysis(doc, include_details=True)


def run_and_save_single_analysis(
    user: dict[str, Any],
    content: str,
    title: str | None = None,
    source: str = "Manual Submission",
    include_in_brand_analytics: bool = False,
    brand_name: str | None = None,
) -> dict[str, Any]:
    result = analyze_single_post(content=content, title=title, source=source)
    return _persist_analysis(
        user,
        result,
        include_in_brand_analytics=include_in_brand_analytics,
        brand_name=brand_name,
    )


def run_and_save_long_analysis(
    user: dict[str, Any],
    content: str,
    title: str | None = None,
    source: str = "Manual Submission",
    include_in_brand_analytics: bool = False,
    brand_name: str | None = None,
) -> dict[str, Any]:
    result = analyze_long_post(content=content, title=title, source=source)
    return _persist_analysis(
        user,
        result,
        include_in_brand_analytics=include_in_brand_analytics,
        brand_name=brand_name,
    )


def run_and_save_multiple_analysis(
    user: dict[str, Any],
    content: str | None = None,
    comments: list[str] | None = None,
    title: str | None = None,
    source: str = "Manual Submission",
    include_in_brand_analytics: bool = False,
    brand_name: str | None = None,
) -> dict[str, Any]:
    if comments and any(c.strip() for c in comments):
        parsed = [c.strip() for c in comments if c and c.strip()]
        raw = content or "\n".join(parsed)
    else:
        raw = (content or "").strip()
        parsed = parse_csv_or_text_comments(raw)

    if not parsed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid comments found in the submission.",
        )

    if len(parsed) > 1000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A maximum of 1,000 comments can be analyzed per batch.",
        )

    result = analyze_multiple_comments(
        comments=parsed,
        raw_content=raw,
        title=title,
        source=source,
    )
    return _persist_analysis(
        user,
        result,
        include_in_brand_analytics=include_in_brand_analytics,
        brand_name=brand_name,
    )


def list_user_analyses(
    user_id: ObjectId,
    search: str | None = None,
    sentiment: str | None = None,
    analysis_type: str | None = None,
    date: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> dict[str, Any]:
    database = get_database()
    coll = database["analyses"]

    query: dict[str, Any] = {"user_id": user_id}

    if sentiment and sentiment != "all":
        query["sentiment"] = sentiment.upper()

    if analysis_type and analysis_type != "all":
        query["type"] = analysis_type

    if date:
        query["date"] = date

    if search and search.strip():
        escaped = re.escape(search.strip())
        regex = {"$regex": escaped, "$options": "i"}
        query["$or"] = [
            {"title": regex},
            {"content": regex},
            {"source": regex},
            {"summary": regex},
        ]

    total = coll.count_documents(query)
    cursor = (
        coll.find(query)
        .sort("created_at", DESCENDING)
        .skip(max(0, skip))
        .limit(min(max(1, limit), 100))
    )

    items = [serialize_analysis(doc, include_details=False) for doc in cursor]
    return {"items": items, "total": total}


def get_user_analysis_by_id(user_id: ObjectId, analysis_id: str) -> dict[str, Any]:
    if not ObjectId.is_valid(analysis_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis ID.",
        )

    doc = get_database()["analyses"].find_one(
        {"_id": ObjectId(analysis_id), "user_id": user_id}
    )
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )

    return serialize_analysis(doc, include_details=True)


def delete_user_analysis(user_id: ObjectId, analysis_id: str) -> dict[str, str]:
    if not ObjectId.is_valid(analysis_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis ID.",
        )

    result = get_database()["analyses"].delete_one(
        {"_id": ObjectId(analysis_id), "user_id": user_id}
    )
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )

    return {"message": "Analysis deleted permanently."}


def export_analysis_as_csv(analysis: dict[str, Any]) -> str:
    """Build a CSV report string for any analysis mode."""
    buffer = io.StringIO()
    writer = csv.writer(buffer)

    writer.writerow(["Field", "Value"])
    writer.writerow(["ID", analysis["id"]])
    writer.writerow(["Title", analysis["title"]])
    writer.writerow(["Type", analysis["type"]])
    writer.writerow(["Source", analysis["source"]])
    writer.writerow(["Date", f"{analysis['date']} {analysis['time']}"])
    writer.writerow(["Overall Sentiment", analysis["sentiment"]])
    writer.writerow(["Polarity", analysis["polarity"]])
    writer.writerow(["Confidence", f"{round(analysis['confidence'] * 100)}%"])
    writer.writerow(["Dominant Emotion", analysis["dominant_emotion"]])
    writer.writerow(["Summary", analysis["summary"]])
    writer.writerow([])

    if analysis.get("aspects"):
        writer.writerow(["Aspect", "Sentiment", "Mentions", "Positive", "Negative", "Neutral", "Score"])
        for aspect in analysis["aspects"]:
            writer.writerow([
                aspect["aspect"],
                aspect["sentiment"],
                aspect["mentions"],
                aspect["positive"],
                aspect["negative"],
                aspect["neutral"],
                aspect["score"],
            ])
        writer.writerow([])

    if analysis.get("comments"):
        writer.writerow(["#", "Comment", "Sentiment", "Polarity", "Confidence", "Dominant Emotion"])
        for item in analysis["comments"]:
            writer.writerow([
                item["index"],
                item["text"],
                item["sentiment"],
                item["polarity"],
                f"{round(item['confidence'] * 100)}%",
                item["dominant_emotion"],
            ])
    elif analysis.get("paragraphs"):
        writer.writerow(["Paragraph #", "Text", "Sentiment", "Polarity", "Dominant Emotion"])
        for para in analysis["paragraphs"]:
            writer.writerow([
                para["index"],
                para["text"],
                para["sentiment"],
                para["polarity"],
                para["dominant_emotion"],
            ])

    return buffer.getvalue()
