"""Business Intelligence service for Brand Monitoring, Opinion X-Ray, Competitors, Trends & Reports."""

from __future__ import annotations

import csv
import html
import io
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING

from app.database.connection import get_database
from app.services.notification_service import create_notification
from app.services.sentiment_engine import (
    EMOTION_META,
    analyze_long_post,
    analyze_single_post,
    parse_csv_or_text_comments,
)

PERIOD_LABELS: dict[str, tuple[str, int | None]] = {
    "7d": ("Last 7 Days", 7),
    "30d": ("Last 30 Days", 30),
    "90d": ("Last 90 Days", 90),
    "all": ("All Time", None),
}

BUSINESS_TOPIC_KEYWORDS: dict[str, set[str]] = {
    "Features & UX": {
        "interface", "ui", "ux", "design", "intuitive", "layout", "feature",
        "features", "onboarding", "workflow", "sleek", "clean", "clunky",
        "easy", "confusing", "dashboard", "experience",
    },
    "Product Quality": {
        "quality", "build", "durable", "solid", "defect", "defective",
        "craft", "material", "hardware", "product", "outstanding",
    },
    "Delivery & Shipping": {
        "delivery", "shipping", "shipped", "package", "packaging",
        "arrived", "late", "delay", "delayed", "delays", "courier",
    },
    "Customer Support": {
        "support", "service", "staff", "agent", "helpdesk", "response",
        "respond", "billing", "helpful", "resolved", "rude", "customer",
    },
    "Performance & Reliability": {
        "performance", "speed", "fast", "slow", "lag", "laggy", "crash",
        "crashes", "crashing", "bug", "bugs", "reliable", "unreliable",
        "uptime", "smooth", "warm", "heat", "stable",
    },
    "Pricing & Value": {
        "price", "pricing", "cost", "costly", "expensive", "overpriced",
        "cheap", "affordable", "competitive", "value", "money", "plan",
    },
    "Display Quality": {
        "display", "screen", "brightness", "resolution", "oled", "amoled", "viewing",
    },
    "Camera Quality": {
        "camera", "photo", "photos", "picture", "pictures", "video", "lens", "zoom",
    },
    "Battery Performance": {
        "battery", "charge", "charging", "charger", "power", "drain", "drains",
    },
}


def create_business_indexes() -> None:
    """Create MongoDB indexes for business brand monitoring, reports, and insights."""
    db = get_database()
    records = db["brand_records"]
    records.create_index([("user_id", 1), ("brand_lower", 1), ("created_at", DESCENDING)])
    records.create_index([("user_id", 1), ("sentiment", 1)])
    records.create_index([("user_id", 1), ("source_type", 1)])
    records.create_index([("user_id", 1), ("date", 1)])

    reports = db["business_reports"]
    reports.create_index([("user_id", 1), ("created_at", DESCENDING)])

    insights = db["business_insights"]
    insights.create_index([("user_id", 1), ("brand_lower", 1), ("period", 1)])


def _primary_brand(user: dict[str, Any]) -> str:
    company = (user.get("company_name") or "").strip()
    return company if company else "My Brand"


def _extract_business_topics(text: str) -> list[str]:
    tokens = set(re.findall(r"[a-zA-Z0-9']+", text.lower()))
    matched: list[str] = []
    for topic, keywords in BUSINESS_TOPIC_KEYWORDS.items():
        if tokens & keywords:
            matched.append(topic)
    return matched if matched else ["General Feedback"]


def _analyze_record_payload(
    content: str,
    brand: str,
    record_type: str,
    source_type: str,
    author: str,
    created_at: datetime,
    is_competitor: bool = False,
    analysis_id: ObjectId | None = None,
) -> dict[str, Any]:
    res = analyze_single_post(content=content, source=source_type)
    topics = _extract_business_topics(content)
    return {
        "brand": brand.strip(),
        "brand_lower": brand.strip().lower(),
        "is_competitor": is_competitor,
        "record_type": record_type,
        "source_type": source_type,
        "author": author,
        "content": content.strip(),
        "sentiment": res["sentiment"],
        "polarity": res["polarity"],
        "confidence": res["confidence"],
        "sentiment_breakdown": res["sentiment_breakdown"],
        "emotions": res["emotions"],
        "dominant_emotion": res["dominant_emotion"],
        "aspects": res["aspects"],
        "keywords": res["keywords"],
        "opinion_xray": res["opinion_xray"],
        "topics": topics,
        "analysis_id": analysis_id,
        "date": created_at.strftime("%Y-%m-%d"),
        "created_at": created_at,
    }


def _serialize_record(doc: dict[str, Any]) -> dict[str, Any]:
    created_at = doc.get("created_at")
    return {
        "id": str(doc["_id"]),
        "brand": doc.get("brand", ""),
        "is_competitor": bool(doc.get("is_competitor", False)),
        "record_type": doc.get("record_type", "tweet"),
        "source_type": doc.get("source_type", "manual_input"),
        "author": doc.get("author", "@customer"),
        "content": doc.get("content", ""),
        "sentiment": doc.get("sentiment", "NEUTRAL"),
        "polarity": doc.get("polarity", 0.0),
        "confidence": doc.get("confidence", 0.0),
        "sentiment_breakdown": doc.get("sentiment_breakdown", {}),
        "emotions": doc.get("emotions", []),
        "dominant_emotion": doc.get("dominant_emotion", "Other"),
        "aspects": doc.get("aspects", []),
        "keywords": doc.get("keywords", []),
        "opinion_xray": doc.get("opinion_xray", []),
        "topics": doc.get("topics", []),
        "analysis_id": str(doc["analysis_id"]) if doc.get("analysis_id") else None,
        "date": doc.get("date", ""),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at or ""),
    }


def _period_bounds(period: str) -> tuple[str, datetime | None, datetime | None]:
    label, days = PERIOD_LABELS.get(period, PERIOD_LABELS["7d"])
    if days is None:
        return label, None, None
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    prev_start = start - timedelta(days=days)
    return label, start, prev_start


def _query_brand_records(
    user_id: ObjectId,
    brand: str | None = None,
    period: str = "7d",
    search: str | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], str]:
    db = get_database()
    coll = db["brand_records"]
    label, start, prev_start = _period_bounds(period)

    base_query: dict[str, Any] = {"user_id": user_id}
    if brand and brand.strip() and brand.strip().lower() != "all":
        base_query["brand_lower"] = brand.strip().lower()
    else:
        base_query["is_competitor"] = False

    if search and search.strip():
        escaped = re.escape(search.strip())
        regex = {"$regex": escaped, "$options": "i"}
        base_query["$or"] = [
            {"content": regex},
            {"author": regex},
            {"brand": regex},
            {"topics": regex},
        ]

    current_query = dict(base_query)
    if start is not None:
        current_query["created_at"] = {"$gte": start}

    docs = list(coll.find(current_query).sort("created_at", DESCENDING))

    prev_docs: list[dict[str, Any]] = []
    if start is not None and prev_start is not None:
        prev_query = dict(base_query)
        prev_query["created_at"] = {"$gte": prev_start, "$lt": start}
        prev_docs = list(coll.find(prev_query).sort("created_at", DESCENDING))

    return docs, prev_docs, label


def _compute_health_metrics(docs: list[dict[str, Any]]) -> dict[str, Any]:
    total = len(docs)
    counts = Counter({"POSITIVE": 0, "NEGATIVE": 0, "NEUTRAL": 0, "MIXED": 0})
    for d in docs:
        sent = d.get("sentiment", "NEUTRAL")
        counts[sent if sent in counts else "NEUTRAL"] += 1

    if total == 0:
        return {
            "total": 0,
            "counts": counts,
            "pos_pct": 0.0,
            "neg_pct": 0.0,
            "neu_pct": 0.0,
            "mix_pct": 0.0,
            "health_score": 0,
            "health_status": "No Data",
            "positive_gain": 0.0,
            "negative_penalty": 0.0,
            "volume_trend": 0.0,
            "score_index": 0.0,
            "risk_level": "Low Risk",
        }

    pos_pct = round((counts["POSITIVE"] / total) * 100, 1)
    neg_pct = round((counts["NEGATIVE"] / total) * 100, 1)
    neu_pct = round((counts["NEUTRAL"] / total) * 100, 1)
    mix_pct = round(max(0.0, 100.0 - pos_pct - neg_pct - neu_pct), 1)

    positive_gain = round((pos_pct / 100.0) * 45.0, 1)
    negative_penalty = round((neg_pct / 100.0) * 45.0 + (mix_pct / 100.0) * 10.0, 1)
    volume_trend = round(min(10.0, total * 0.45) + (2.0 if pos_pct >= neg_pct else -2.0), 1)
    health_score = max(0, min(100, round(50.0 + positive_gain - negative_penalty + volume_trend)))

    if health_score >= 70:
        health_status = "Healthy"
    elif health_score >= 45:
        health_status = "Moderate"
    else:
        health_status = "At Risk"

    if neg_pct >= 40 or health_score < 35:
        risk_level = "Critical Risk"
    elif neg_pct >= 25 or health_score < 55:
        risk_level = "High Risk"
    elif neg_pct >= 15:
        risk_level = "Moderate Risk"
    else:
        risk_level = "Low Risk"

    score_index = round(max(0.0, min(100.0, 50.0 + (pos_pct - neg_pct) * 0.5)), 1)

    return {
        "total": total,
        "counts": counts,
        "pos_pct": pos_pct,
        "neg_pct": neg_pct,
        "neu_pct": neu_pct,
        "mix_pct": mix_pct,
        "health_score": health_score,
        "health_status": health_status,
        "positive_gain": positive_gain,
        "negative_penalty": -negative_penalty,
        "volume_trend": volume_trend,
        "score_index": score_index,
        "risk_level": risk_level,
    }


def _compute_emotions(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    total = len(docs)
    if total == 0:
        return [
            {"label": name, "emoji": meta["emoji"], "value": 0.0, "color": meta["color"]}
            for name, meta in EMOTION_META.items()
        ]
    totals: dict[str, float] = defaultdict(float)
    for d in docs:
        for emo in d.get("emotions", []):
            label = emo.get("label")
            if label in EMOTION_META:
                totals[label] += float(emo.get("value", 0))
    return [
        {
            "label": name,
            "emoji": meta["emoji"],
            "value": round(totals[name] / total, 1),
            "color": meta["color"],
        }
        for name, meta in EMOTION_META.items()
    ]


def _compute_daily_series(docs: list[dict[str, Any]], period: str) -> list[dict[str, Any]]:
    _, days = PERIOD_LABELS.get(period, PERIOD_LABELS["7d"])
    span = min(days, 14) if days else 7
    now = datetime.now(timezone.utc)
    buckets: dict[str, dict[str, int]] = {}
    ordered_dates: list[str] = []
    for offset in range(span - 1, -1, -1):
        day_str = (now - timedelta(days=offset)).strftime("%Y-%m-%d")
        ordered_dates.append(day_str)
        buckets[day_str] = {"positive": 0, "negative": 0, "mixed": 0, "neutral": 0, "total": 0}

    for d in docs:
        day = d.get("date")
        if day in buckets:
            buckets[day]["total"] += 1
            sent = d.get("sentiment", "NEUTRAL").lower()
            if sent in buckets[day]:
                buckets[day][sent] += 1

    # If records exist outside the recent window (e.g. "all"), show actual record dates
    if docs and all(b["total"] == 0 for b in buckets.values()):
        date_groups: dict[str, dict[str, int]] = defaultdict(
            lambda: {"positive": 0, "negative": 0, "mixed": 0, "neutral": 0, "total": 0}
        )
        for d in docs:
            day = d.get("date") or datetime.now(timezone.utc).strftime("%Y-%m-%d")
            date_groups[day]["total"] += 1
            sent = d.get("sentiment", "NEUTRAL").lower()
            if sent in date_groups[day]:
                date_groups[day][sent] += 1
        ordered_dates = sorted(date_groups.keys())[-10:]
        buckets = date_groups

    return [
        {
            "date": day,
            "label": day[5:],  # MM-DD
            "positive": buckets[day]["positive"],
            "negative": buckets[day]["negative"],
            "mixed": buckets[day]["mixed"],
            "neutral": buckets[day]["neutral"],
            "total": buckets[day]["total"],
        }
        for day in ordered_dates
    ]


def _compute_topics(
    docs: list[dict[str, Any]],
    prev_docs: list[dict[str, Any]],
    limit: int = 10,
) -> list[dict[str, Any]]:
    total = len(docs)
    if total == 0:
        return []

    stats: dict[str, dict[str, int]] = defaultdict(lambda: {"count": 0, "positive": 0, "negative": 0})
    for d in docs:
        sent = d.get("sentiment", "NEUTRAL")
        for topic in d.get("topics") or ["General Feedback"]:
            stats[topic]["count"] += 1
            if sent == "POSITIVE":
                stats[topic]["positive"] += 1
            elif sent in {"NEGATIVE", "MIXED"}:
                stats[topic]["negative"] += 1

    prev_counts: Counter[str] = Counter()
    for d in prev_docs:
        for topic in d.get("topics") or ["General Feedback"]:
            prev_counts[topic] += 1

    items: list[dict[str, Any]] = []
    for topic, info in stats.items():
        cnt = info["count"]
        prev_cnt = prev_counts.get(topic, 0)
        if prev_cnt > 0:
            delta_pct = round(((cnt - prev_cnt) / prev_cnt) * 100)
        else:
            delta_pct = 100 if cnt > 0 else 0
        items.append(
            {
                "topic": topic,
                "count": cnt,
                "share_pct": round((cnt / total) * 100, 1),
                "positive_pct": round((info["positive"] / cnt) * 100, 1),
                "negative_count": info["negative"],
                "trend_delta_pct": delta_pct,
            }
        )

    items.sort(key=lambda x: (-x["count"], -x["positive_pct"], x["topic"]))
    for idx, item in enumerate(items[:limit]):
        item["rank"] = idx + 1
    return items[:limit]


def _compute_complaints(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    complaint_docs = [d for d in docs if d.get("sentiment") in {"NEGATIVE", "MIXED"}]
    if not complaint_docs:
        return []
    counts: Counter[str] = Counter()
    for d in complaint_docs:
        for topic in d.get("topics") or ["General Feedback"]:
            counts[topic] += 1
    total_hits = sum(counts.values()) or 1
    return [
        {
            "topic": topic,
            "count": count,
            "percentage": round((count / total_hits) * 100),
        }
        for topic, count in counts.most_common(6)
    ]


def _available_brands(user: dict[str, Any]) -> tuple[list[str], list[str]]:
    db = get_database()
    primary = _primary_brand(user)
    docs = list(
        db["brand_records"].find(
            {"user_id": user["_id"]},
            {"brand": 1, "is_competitor": 1},
        )
    )
    own_brands: list[str] = [primary]
    comp_brands: list[str] = []
    seen_own = {primary.lower()}
    seen_comp: set[str] = set()
    for d in docs:
        name = (d.get("brand") or "").strip()
        if not name:
            continue
        low = name.lower()
        if d.get("is_competitor"):
            if low not in seen_comp and low not in seen_own:
                seen_comp.add(low)
                comp_brands.append(name)
        else:
            if low not in seen_own:
                seen_own.add(low)
                own_brands.append(name)
    return own_brands, comp_brands


def _evaluate_business_import_alerts(
    user: dict[str, Any],
    brand: str,
    inserted_docs: list[dict[str, Any]],
) -> None:
    if not inserted_docs:
        return
    prefs = user.get("preferences") or {}
    notif_prefs = prefs.get("notifications") or {}
    threshold = int(prefs.get("negativeThreshold", 15))
    total = len(inserted_docs)
    neg_count = sum(1 for d in inserted_docs if d.get("sentiment") == "NEGATIVE")
    neg_pct = round((neg_count / total) * 100)

    if notif_prefs.get("brandMentions", True):
        create_notification(
            user_id=user["_id"],
            notif_type="brand_mention",
            title=f"New Brand Mentions Imported ({brand})",
            message=f"Added {total} analyzed record(s) into {brand} brand monitoring.",
        )

    if notif_prefs.get("negativeSpike", True) and neg_pct >= threshold and neg_count > 0:
        create_notification(
            user_id=user["_id"],
            notif_type="negative_spike",
            title=f"Negative Spike Alert: {brand}",
            message=f"{neg_pct}% of imported mentions for {brand} are negative (threshold: {threshold}%).",
        )


def ingest_analysis_into_brand_records(
    user: dict[str, Any],
    analysis_doc: dict[str, Any],
    brand_name: str | None = None,
) -> int:
    """Ingest a saved analysis (single, long, or multiple comments) into brand_records."""
    if user.get("account_type") != "business":
        return 0

    brand = (brand_name or "").strip() or _primary_brand(user)
    now = datetime.now(timezone.utc)
    a_type = analysis_doc.get("type", "single_post")
    source_raw = (analysis_doc.get("source") or "").lower()
    source_type = "csv_upload" if "csv" in source_raw else "manual_input"
    author = f"@{user.get('full_name', 'team').split()[0].lower()}"

    to_insert: list[dict[str, Any]] = []
    if a_type == "multiple_comments" and analysis_doc.get("comments"):
        for c in analysis_doc["comments"]:
            text = (c.get("text") or "").strip()
            if not text:
                continue
            rec = _analyze_record_payload(
                content=text,
                brand=brand,
                record_type="comment",
                source_type=source_type,
                author=author,
                created_at=now,
                is_competitor=False,
                analysis_id=analysis_doc.get("_id"),
            )
            rec["user_id"] = user["_id"]
            to_insert.append(rec)
    else:
        content = (analysis_doc.get("content") or "").strip()
        if content:
            rec = _analyze_record_payload(
                content=content,
                brand=brand,
                record_type="review" if a_type == "long_post" else "tweet",
                source_type=source_type,
                author=author,
                created_at=now,
                is_competitor=False,
                analysis_id=analysis_doc.get("_id"),
            )
            rec["user_id"] = user["_id"]
            to_insert.append(rec)

    if to_insert:
        get_database()["brand_records"].insert_many(to_insert)
    return len(to_insert)


def get_business_overview(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
    search: str | None = None,
) -> dict[str, Any]:
    own_brands, comp_brands = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]

    docs, prev_docs, period_label = _query_brand_records(
        user["_id"], brand=selected_brand, period=period, search=search
    )
    metrics = _compute_health_metrics(docs)
    prev_metrics = _compute_health_metrics(prev_docs)

    sentiment_distribution = [
        {"label": "Positive", "value": metrics["pos_pct"], "count": metrics["counts"]["POSITIVE"], "color": "#10b981"},
        {"label": "Negative", "value": metrics["neg_pct"], "count": metrics["counts"]["NEGATIVE"], "color": "#f43f5e"},
        {"label": "Neutral", "value": metrics["neu_pct"], "count": metrics["counts"]["NEUTRAL"], "color": "#818cf8"},
        {"label": "Mixed", "value": metrics["mix_pct"], "count": metrics["counts"]["MIXED"], "color": "#f59e0b"},
    ]
    emotions = _compute_emotions(docs)
    trending_topics = _compute_topics(docs, prev_docs, limit=5)
    daily = _compute_daily_series(docs, period)

    tweets_count = sum(1 for d in docs if d.get("record_type") == "tweet")
    comments_count = len(docs) - tweets_count
    issues_count = metrics["counts"]["NEGATIVE"] + metrics["counts"]["MIXED"]
    prev_issues = prev_metrics["counts"]["NEGATIVE"] + prev_metrics["counts"]["MIXED"]

    mentions_delta = (
        round(((metrics["total"] - prev_metrics["total"]) / prev_metrics["total"]) * 100)
        if prev_metrics["total"] > 0
        else (100 if metrics["total"] > 0 else 0)
    )
    health_delta = metrics["health_score"] - prev_metrics["health_score"] if prev_metrics["total"] > 0 else (
        metrics["health_score"] if metrics["total"] > 0 else 0
    )
    pos_delta_pp = round(metrics["pos_pct"] - prev_metrics["pos_pct"], 1) if prev_metrics["total"] > 0 else metrics["pos_pct"]
    pos_rel_pct = (
        round(((metrics["pos_pct"] - prev_metrics["pos_pct"]) / prev_metrics["pos_pct"]) * 100, 1)
        if prev_metrics["pos_pct"] > 0
        else (round(metrics["pos_pct"], 1) if metrics["total"] > 0 else 0.0)
    )
    issues_delta = (
        round(((issues_count - prev_issues) / prev_issues) * 100)
        if prev_issues > 0
        else (issues_count * 5 if issues_count > 0 else 0)
    )

    xray_samples = [_serialize_record(d) for d in docs[:5]]

    # Competitor preview (selected brand + up to 2 competitors)
    preview_brands = [selected_brand] + comp_brands[:2]
    competitor_preview: list[dict[str, Any]] = []
    for b_name in preview_brands:
        b_docs, _, _ = _query_brand_records(user["_id"], brand=b_name, period=period)
        b_m = _compute_health_metrics(b_docs)
        competitor_preview.append({
            "brand": b_name,
            "health_score": b_m["health_score"],
            "mentions": b_m["total"],
            "is_leader": False,
        })
    if competitor_preview:
        top_score = max(c["health_score"] for c in competitor_preview)
        for c in competitor_preview:
            if c["health_score"] == top_score and top_score > 0:
                c["is_leader"] = True
                break

    risk_level = metrics["risk_level"]
    if metrics["total"] == 0:
        risk_summary = "No brand records analyzed yet. Load sample data or import mentions to monitor reputation risk."
        recommended_action = "Go to Data Sources to import CSVs, submit mentions, or load the curated demo dataset."
    elif risk_level == "Low Risk":
        risk_summary = "No major reputation threats detected across analyzed brand channels."
        recommended_action = "Maintain current monitoring cadence and amplify top positive themes."
    elif risk_level == "Moderate Risk":
        risk_summary = f"Moderate negative signal ({metrics['neg_pct']}%) observed; monitor top complaint categories closely."
        recommended_action = "Inspect negative clauses in Opinion X-Ray and prioritize customer support follow-ups."
    else:
        risk_summary = f"Elevated negative volume ({metrics['neg_pct']}%) requires immediate brand intervention."
        recommended_action = "Review complaint clusters immediately and deploy targeted mitigation responses."

    cached_insight = get_database()["business_insights"].find_one(
        {"user_id": user["_id"], "brand_lower": selected_brand.lower()},
        sort=[("updated_at", DESCENDING)],
    )
    if cached_insight:
        ai_summary = cached_insight["summary"]
    elif metrics["total"] > 0:
        ai_summary = (
            f"Positive discussions represent {metrics['pos_pct']}% of analyzed records for {selected_brand}. "
            "Click Refresh Insights for tailored AI recommendations."
        )
    else:
        ai_summary = (
            f"No stored records found for {selected_brand} yet. "
            "Import mentions or load demo data to unlock AI executive insights."
        )

    unread_notifications = get_database()["notifications"].count_documents(
        {"user_id": user["_id"], "is_read": False}
    )

    return {
        "brands": own_brands,
        "competitors": comp_brands,
        "selected_brand": selected_brand,
        "period": period,
        "period_label": period_label,
        "kpis": {
            "health_score": metrics["health_score"],
            "health_status": metrics["health_status"],
            "health_delta": health_delta,
            "total_mentions": metrics["total"],
            "mentions_delta": mentions_delta,
            "tweets_count": tweets_count,
            "comments_count": comments_count,
            "positive_pct": metrics["pos_pct"],
            "positive_delta_pp": pos_delta_pp,
            "positive_rel_pct": pos_rel_pct,
            "positive_count": metrics["counts"]["POSITIVE"],
            "issues_detected": issues_count,
            "issues_delta": issues_delta,
            "negative_pct": metrics["neg_pct"],
            "mixed_pct": metrics["mix_pct"],
            "sparklines": {
                "health": [max(15, metrics["health_score"] - 8 + (p["positive"] - p["negative"]) * 4) for p in daily],
                "mentions": [p["total"] for p in daily],
                "positive": [p["positive"] for p in daily],
                "issues": [p["negative"] + p["mixed"] for p in daily],
            },
        },
        "sentiment_distribution": sentiment_distribution,
        "emotion_distribution": emotions,
        "trending_topics": trending_topics,
        "xray_samples": xray_samples,
        "competitor_preview": competitor_preview,
        "risk_monitor": {
            "level": risk_level,
            "summary": risk_summary,
            "recommended_action": recommended_action,
            "last_checked": "Just now",
            "sparkline": [p["negative"] + p["mixed"] for p in daily],
        },
        "ai_insight_summary": ai_summary,
        "unread_notifications": unread_notifications,
    }


def get_brand_analysis(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
    sentiment: str = "all",
    search: str | None = None,
) -> dict[str, Any]:
    own_brands, _ = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]

    docs, prev_docs, period_label = _query_brand_records(
        user["_id"], brand=selected_brand, period=period, search=search
    )
    metrics = _compute_health_metrics(docs)
    prev_metrics = _compute_health_metrics(prev_docs)
    daily_series = _compute_daily_series(docs, period)
    complaints = _compute_complaints(docs)

    source_counts = Counter({"demo_dataset": 0, "csv_upload": 0, "manual_input": 0})
    tweets_count = 0
    for d in docs:
        st = d.get("source_type", "manual_input")
        source_counts[st if st in source_counts else "manual_input"] += 1
        if d.get("record_type") == "tweet":
            tweets_count += 1

    active_days = sum(1 for day in daily_series if day["total"] > 0) or 1
    daily_avg_mentions = round(metrics["total"] / max(len(daily_series), 1), 1)
    day_pos_rates = [
        (day["positive"] / day["total"]) * 100
        for day in daily_series
        if day["total"] > 0
    ]
    day_neg_rates = [
        (day["negative"] / day["total"]) * 100
        for day in daily_series
        if day["total"] > 0
    ]
    daily_avg_pos = round(sum(day_pos_rates) / len(day_pos_rates), 1) if day_pos_rates else 0.0
    daily_avg_neg = round(sum(day_neg_rates) / len(day_neg_rates), 1) if day_neg_rates else 0.0

    pos_delta_pp = round(metrics["pos_pct"] - prev_metrics["pos_pct"], 1) if prev_metrics["total"] > 0 else metrics["pos_pct"]
    pos_rel_pct = (
        round(((metrics["pos_pct"] - prev_metrics["pos_pct"]) / prev_metrics["pos_pct"]) * 100, 1)
        if prev_metrics["pos_pct"] > 0
        else round(metrics["pos_pct"], 1)
    )

    filtered_docs = docs
    if sentiment and sentiment.lower() != "all":
        target_sent = sentiment.upper()
        filtered_docs = [d for d in docs if d.get("sentiment") == target_sent]

    return {
        "brands": own_brands,
        "selected_brand": selected_brand,
        "period": period,
        "period_label": period_label,
        "total_records": metrics["total"],
        "tweets_count": tweets_count,
        "comments_reviews_count": metrics["total"] - tweets_count,
        "source_counts": {
            "demo_dataset": source_counts["demo_dataset"],
            "csv_upload": source_counts["csv_upload"],
            "manual_input": source_counts["manual_input"],
        },
        "sentiment_distribution": [
            {"label": "Positive", "value": metrics["pos_pct"], "count": metrics["counts"]["POSITIVE"], "color": "#10b981"},
            {"label": "Negative", "value": metrics["neg_pct"], "count": metrics["counts"]["NEGATIVE"], "color": "#f43f5e"},
            {"label": "Neutral", "value": metrics["neu_pct"], "count": metrics["counts"]["NEUTRAL"], "color": "#818cf8"},
            {"label": "Mixed", "value": metrics["mix_pct"], "count": metrics["counts"]["MIXED"], "color": "#f59e0b"},
        ],
        "daily_avg_positive": daily_avg_pos,
        "daily_avg_negative": daily_avg_neg,
        "score_index": metrics["score_index"],
        "daily_avg_mentions": daily_avg_mentions,
        "active_days": active_days,
        "pos_delta_pp": pos_delta_pp,
        "pos_rel_pct": pos_rel_pct,
        "daily_series": daily_series,
        "health_score": {
            "score": metrics["health_score"],
            "status": metrics["health_status"],
            "positive_gain": metrics["positive_gain"],
            "negative_penalty": metrics["negative_penalty"],
            "volume_trend": metrics["volume_trend"],
        },
        "complaint_distribution": complaints,
        "records": [_serialize_record(d) for d in filtered_docs[:50]],
    }


def get_opinion_xray_data(
    user: dict[str, Any],
    brand: str | None = None,
    record_id: str | None = None,
) -> dict[str, Any]:
    db = get_database()
    own_brands, comp_brands = _available_brands(user)
    query: dict[str, Any] = {"user_id": user["_id"]}
    if brand and brand.strip() and brand.strip().lower() != "all":
        query["brand_lower"] = brand.strip().lower()

    docs = list(db["brand_records"].find(query).sort("created_at", DESCENDING).limit(30))
    selected = None
    if record_id and ObjectId.is_valid(record_id):
        found = db["brand_records"].find_one({"_id": ObjectId(record_id), "user_id": user["_id"]})
        if found:
            selected = _serialize_record(found)
    if selected is None and docs:
        selected = _serialize_record(docs[0])

    return {
        "brands": own_brands + comp_brands,
        "records": [_serialize_record(d) for d in docs],
        "selected_record": selected,
    }


def analyze_opinion_xray_text(
    user: dict[str, Any],
    content: str,
    brand_name: str | None = None,
    include_in_brand_analytics: bool = False,
) -> dict[str, Any]:
    res = analyze_long_post(content=content, source="Opinion X-Ray")
    topics = _extract_business_topics(content)
    now = datetime.now(timezone.utc)
    saved_record = None

    if include_in_brand_analytics:
        target_brand = (brand_name or "").strip() or _primary_brand(user)
        author = f"@{user.get('full_name', 'team').split()[0].lower()}"
        rec = _analyze_record_payload(
            content=content,
            brand=target_brand,
            record_type="review" if len(content) > 220 else "tweet",
            source_type="manual_input",
            author=author,
            created_at=now,
            is_competitor=False,
        )
        rec["user_id"] = user["_id"]
        insert_res = get_database()["brand_records"].insert_one(rec)
        rec["_id"] = insert_res.inserted_id
        saved_record = _serialize_record(rec)
        _evaluate_business_import_alerts(user, target_brand, [rec])

    return {
        **res,
        "topics": topics,
        "saved_record": saved_record,
    }


def get_competitor_comparison(
    user: dict[str, Any],
    your_brand: str | None = None,
    comp_a: str | None = None,
    comp_b: str | None = None,
    period: str = "7d",
) -> dict[str, Any]:
    own_brands, comp_brands = _available_brands(user)
    primary = (your_brand or "").strip() or own_brands[0]
    rival_a = (comp_a or "").strip() or (comp_brands[0] if len(comp_brands) > 0 else "Brand B")
    rival_b = (comp_b or "").strip() or (comp_brands[1] if len(comp_brands) > 1 else "Brand C")

    _, _, period_label = _period_bounds(period)
    requested = [b for b in [primary, rival_a, rival_b] if b]

    comparison: list[dict[str, Any]] = []
    primary_docs: list[dict[str, Any]] = []
    for idx, b_name in enumerate(requested):
        b_docs, _, _ = _query_brand_records(user["_id"], brand=b_name, period=period)
        if idx == 0:
            primary_docs = b_docs
        m = _compute_health_metrics(b_docs)
        comparison.append({
            "brand": b_name,
            "health_score": m["health_score"],
            "mentions": m["total"],
            "positive_pct": m["pos_pct"],
            "negative_pct": m["neg_pct"],
            "mixed_pct": m["mix_pct"],
            "neutral_pct": m["neu_pct"],
            "risk_level": m["risk_level"] if m["total"] > 0 else "No Data",
            "is_leader": False,
        })

    populated = [c for c in comparison if c["mentions"] > 0]
    if populated:
        top_score = max(c["health_score"] for c in populated)
        for c in comparison:
            if c["mentions"] > 0 and c["health_score"] == top_score:
                c["is_leader"] = True
                break

    trend_series = _compute_daily_series(primary_docs, period)

    return {
        "available_brands": own_brands + comp_brands,
        "your_brand": primary,
        "comp_a": rival_a,
        "comp_b": rival_b,
        "period": period,
        "period_label": period_label,
        "comparison": comparison,
        "trend_series": trend_series,
    }


def import_competitor_dataset(
    user: dict[str, Any],
    brand_name: str,
    content: str,
    record_type: str = "tweet",
) -> dict[str, Any]:
    parsed = parse_csv_or_text_comments(content)
    if not parsed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid competitor tweets or comments found.",
        )
    if len(parsed) > 500:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A maximum of 500 competitor records can be imported per batch.",
        )

    now = datetime.now(timezone.utc)
    is_comp = brand_name.strip().lower() != _primary_brand(user).lower()
    docs_to_insert: list[dict[str, Any]] = []
    for idx, line in enumerate(parsed):
        rec = _analyze_record_payload(
            content=line,
            brand=brand_name,
            record_type=record_type,
            source_type="manual_input",
            author=f"@comp_user_{idx + 1}",
            created_at=now - timedelta(minutes=idx),
            is_competitor=is_comp,
        )
        rec["user_id"] = user["_id"]
        docs_to_insert.append(rec)

    get_database()["brand_records"].insert_many(docs_to_insert)
    return {
        "imported_count": len(docs_to_insert),
        "brand": brand_name.strip(),
        "message": f"Analyzed and imported {len(docs_to_insert)} record(s) for {brand_name.strip()}.",
    }


def get_trends_and_insights(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
    sentiment: str = "all",
    topic: str | None = None,
) -> dict[str, Any]:
    own_brands, _ = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]

    docs, prev_docs, period_label = _query_brand_records(user["_id"], brand=selected_brand, period=period)
    metrics = _compute_health_metrics(docs)
    top_topics = _compute_topics(docs, prev_docs, limit=10)
    emotions = _compute_emotions(docs)

    source_counts = Counter({"demo_dataset": 0, "csv_upload": 0, "manual_input": 0})
    tweets_count = 0
    for d in docs:
        st = d.get("source_type", "manual_input")
        source_counts[st if st in source_counts else "manual_input"] += 1
        if d.get("record_type") == "tweet":
            tweets_count += 1

    risk_level = metrics["risk_level"]
    if metrics["total"] == 0:
        risk_desc = "No brand records analyzed in this period yet."
        rec_action = "Import tweets or load the sample dataset in Data Sources to begin monitoring."
    elif risk_level == "Low Risk":
        risk_desc = "No major reputation threats detected across analyzed channels."
        rec_action = "Maintain current monitoring cadence and amplify top positive themes."
    elif risk_level == "Moderate Risk":
        risk_desc = f"Negative mentions stand at {metrics['neg_pct']}%. Watch emerging complaints closely."
        rec_action = "Prioritize the top negative topics and review affected customer threads via Opinion X-Ray."
    else:
        risk_desc = f"High negative concentration ({metrics['neg_pct']}%) detected across channels."
        rec_action = "Escalate top complaint drivers immediately and publish corrective customer communication."

    filtered = docs
    if sentiment and sentiment.lower() != "all":
        target_sent = sentiment.upper()
        filtered = [d for d in filtered if d.get("sentiment") == target_sent]
    if topic and topic.strip():
        t_low = topic.strip().lower()
        filtered = [
            d for d in filtered
            if any(t.lower() == t_low for t in (d.get("topics") or []))
        ]

    return {
        "brands": own_brands,
        "selected_brand": selected_brand,
        "period": period,
        "period_label": period_label,
        "total_records": metrics["total"],
        "tweets_count": tweets_count,
        "comments_reviews_count": metrics["total"] - tweets_count,
        "source_counts": {
            "demo_dataset": source_counts["demo_dataset"],
            "csv_upload": source_counts["csv_upload"],
            "manual_input": source_counts["manual_input"],
        },
        "top_topics": top_topics,
        "emotion_distribution": emotions,
        "risk_monitor": {
            "level": risk_level,
            "description": risk_desc,
            "recommended_action": rec_action,
        },
        "records": [_serialize_record(d) for d in filtered[:50]],
    }


def get_data_sources_status(user: dict[str, Any]) -> dict[str, Any]:
    db = get_database()
    docs = list(db["brand_records"].find({"user_id": user["_id"]}))

    by_source: dict[str, dict[str, Any]] = {
        "demo_dataset": {"count": 0, "last_sync": None},
        "csv_upload": {"count": 0, "last_sync": None},
        "manual_input": {"count": 0, "last_sync": None},
    }
    brand_source_counter: Counter[tuple[str, str]] = Counter()

    for d in docs:
        st = d.get("source_type", "manual_input")
        if st not in by_source:
            st = "manual_input"
        by_source[st]["count"] += 1
        created = d.get("created_at")
        if isinstance(created, datetime):
            prev = by_source[st]["last_sync"]
            if prev is None or created > prev:
                by_source[st]["last_sync"] = created
        brand_source_counter[(d.get("brand", _primary_brand(user)), st)] += 1

    def fmt_sync(dt: datetime | None) -> str:
        return dt.strftime("%m/%d/%Y, %I:%M:%S %p") if dt else "Never"

    sources = [
        {
            "id": "demo_dataset",
            "title": "TweetSense Curated Demo Dataset",
            "type": "demo_dataset",
            "status": "Connected",
            "records": by_source["demo_dataset"]["count"],
            "last_sync": fmt_sync(by_source["demo_dataset"]["last_sync"]),
        },
        {
            "id": "csv_upload",
            "title": "CSV & Bulk Feedback Importer",
            "type": "csv_upload",
            "status": "Connected",
            "records": by_source["csv_upload"]["count"],
            "last_sync": fmt_sync(by_source["csv_upload"]["last_sync"]),
        },
        {
            "id": "manual_input",
            "title": "Manual Tweet & Review Submissions",
            "type": "manual_input",
            "status": "Connected",
            "records": by_source["manual_input"]["count"],
            "last_sync": fmt_sync(by_source["manual_input"]["last_sync"]),
        },
        {
            "id": "external_api",
            "title": "X (Twitter) Live Stream API",
            "type": "external_api",
            "status": "Setup Required",
            "records": 0,
            "last_sync": "Never",
            "note": "External X API bearer token not connected. Use CSV upload, manual submission, or demo dataset.",
        },
    ]

    brand_source_counts = [
        {"brand": brand, "source_type": src, "count": count}
        for (brand, src), count in sorted(
            brand_source_counter.items(),
            key=lambda item: (-item[1], item[0][0]),
        )
    ]

    return {
        "default_brand": _primary_brand(user),
        "sources": sources,
        "brand_source_counts": brand_source_counts,
        "total_records": len(docs),
    }


def import_brand_records(
    user: dict[str, Any],
    brand: str,
    content: str,
    record_type: str = "tweet",
    source_type: str = "manual_input",
    author: str | None = None,
) -> dict[str, Any]:
    parsed = parse_csv_or_text_comments(content)
    if not parsed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid tweets or comments found in the submission.",
        )
    if len(parsed) > 1000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A maximum of 1,000 records can be imported per batch.",
        )

    now = datetime.now(timezone.utc)
    default_author = author or f"@{user.get('full_name', 'brand').split()[0].lower()}"
    is_comp = brand.strip().lower() != _primary_brand(user).lower()

    docs_to_insert: list[dict[str, Any]] = []
    for idx, line in enumerate(parsed):
        rec = _analyze_record_payload(
            content=line,
            brand=brand,
            record_type=record_type,
            source_type=source_type,
            author=default_author,
            created_at=now - timedelta(seconds=idx),
            is_competitor=is_comp,
        )
        rec["user_id"] = user["_id"]
        docs_to_insert.append(rec)

    res = get_database()["brand_records"].insert_many(docs_to_insert)
    for rec, oid in zip(docs_to_insert, res.inserted_ids):
        rec["_id"] = oid

    try:
        _evaluate_business_import_alerts(user, brand.strip(), docs_to_insert)
    except Exception:
        pass

    return {
        "imported_count": len(docs_to_insert),
        "brand": brand.strip(),
        "source_type": source_type,
        "message": f"Analyzed and imported {len(docs_to_insert)} record(s) into {brand.strip()}.",
    }


def load_demo_dataset(user: dict[str, Any]) -> dict[str, Any]:
    """Seed realistic curated demo brand records for the user's brand + Brand B + Brand C."""
    db = get_database()
    brand = _primary_brand(user)
    now = datetime.now(timezone.utc)

    # Replace previous demo_dataset entries for this user so repeated clicks stay clean
    db["brand_records"].delete_many({"user_id": user["_id"], "source_type": "demo_dataset"})

    primary_samples: list[tuple[int, str, str, str]] = [
        (0, "comment", "@sample_user", "The interface is amazing, but delivery took too long."),
        (0, "tweet", "@sample_user", f"{brand} product quality is super solid and onboarding was fast!"),
        (1, "tweet", "@sample_user", "Customer service resolved my billing question quickly. Happy customer!"),
        (2, "review", "@sample_user", "Pricing is reasonable, however customer support took two days to respond."),
        (2, "comment", "@liam_ops", "Product quality is outstanding and the onboarding workflow is super intuitive."),
        (2, "tweet", "@maya_ux", "Clean design and crisp display! Love how responsive the dashboard feels."),
        (2, "tweet", "@dev_arjun", "Performance is smooth and reliable during peak campaigns."),
        (3, "comment", "@nina_pm", "Shipping was delayed by three days, though the packaging quality was good."),
        (3, "tweet", "@alex_tech", f"Really impressed with {brand} features and value for money!"),
        (3, "review", "@priya_k", "Great interface overall, easy workflow and helpful analytics."),
        (3, "tweet", "@sam_founder", "Customer support team was friendly and solved our setup issue fast."),
        (4, "comment", "@jordan_r", "Delivery arrived late and support response was slow this week."),
        (4, "tweet", "@kiran_dev", "Battery performance and display brightness look great on the new update."),
        (5, "tweet", "@elena_m", f"Switched to {brand} recently and the intuitive UX saved our team hours."),
        (5, "comment", "@omar_s", "The price feels fair for the features, still room for improvement in shipping."),
        (5, "tweet", "@chloe_w", "Super reliable product quality and seamless experience!"),
        (6, "review", "@tara_v", "Camera and display quality are top tier, happy with the purchase."),
        (6, "comment", "@ryan_b", "App crashed twice on upload, frustrating delay when exporting reports."),
    ]

    brand_b_samples: list[tuple[int, str, str, str]] = [
        (0, "tweet", "@user_b1", "Brand B has an incredible interface, fast onboarding, and stellar support!"),
        (1, "review", "@user_b2", "Outstanding build quality and super smooth performance every day."),
        (2, "tweet", "@user_b3", "Love Brand B's responsive customer service and reliable delivery."),
        (3, "comment", "@user_b4", "Great value for money and very clean design."),
        (4, "tweet", "@user_b5", "Brand B pricing is fair, works great overall."),
    ]

    brand_c_samples: list[tuple[int, str, str, str]] = [
        (0, "tweet", "@user_c1", "Brand C support is terrible and delivery was delayed again."),
        (1, "comment", "@user_c2", "Buggy interface, slow crashes, and overpriced for what it offers."),
        (2, "review", "@user_c3", "Disappointed with Brand C customer service; poor response time."),
        (4, "tweet", "@user_c4", "The design is decent, though performance is unreliable."),
    ]

    docs: list[dict[str, Any]] = []
    for day_offset, r_type, author, text in primary_samples:
        rec = _analyze_record_payload(
            content=text,
            brand=brand,
            record_type=r_type,
            source_type="demo_dataset",
            author=author,
            created_at=now - timedelta(days=day_offset, hours=len(docs) % 8),
            is_competitor=False,
        )
        rec["user_id"] = user["_id"]
        docs.append(rec)

    for day_offset, r_type, author, text in brand_b_samples:
        rec = _analyze_record_payload(
            content=text,
            brand="Brand B",
            record_type=r_type,
            source_type="demo_dataset",
            author=author,
            created_at=now - timedelta(days=day_offset, hours=2),
            is_competitor=True,
        )
        rec["user_id"] = user["_id"]
        docs.append(rec)

    for day_offset, r_type, author, text in brand_c_samples:
        rec = _analyze_record_payload(
            content=text,
            brand="Brand C",
            record_type=r_type,
            source_type="demo_dataset",
            author=author,
            created_at=now - timedelta(days=day_offset, hours=3),
            is_competitor=True,
        )
        rec["user_id"] = user["_id"]
        docs.append(rec)

    db["brand_records"].insert_many(docs)
    return {
        "inserted_count": len(docs),
        "primary_brand": brand,
        "message": f"Loaded {len(docs)} curated demo records across {brand}, Brand B, and Brand C.",
    }


def _build_executive_insights(
    brand: str,
    period_label: str,
    docs: list[dict[str, Any]],
    prev_docs: list[dict[str, Any]],
) -> dict[str, Any]:
    metrics = _compute_health_metrics(docs)
    topics = _compute_topics(docs, prev_docs, limit=5)
    complaints = _compute_complaints(docs)
    emotions = _compute_emotions(docs)

    if metrics["total"] == 0:
        return {
            "summary": f"No brand records found for {brand} ({period_label}). Import mentions or load demo data first.",
            "strengths": [],
            "risks": [],
            "recommendations": [
                "Visit Data Sources to upload a CSV, paste customer feedback, or load the curated demo dataset."
            ],
        }

    top_emo = max(emotions, key=lambda e: e["value"])
    pos_topics = [t["topic"] for t in topics if t["positive_pct"] >= 50][:3]
    complaint_names = [c["topic"] for c in complaints[:3]]

    summary = (
        f"Across {metrics['total']} analyzed records for {brand} ({period_label}), "
        f"Brand Health Score is {metrics['health_score']}/100 ({metrics['health_status']}) with "
        f"{metrics['pos_pct']}% positive, {metrics['neg_pct']}% negative, and {metrics['mix_pct']}% mixed sentiment. "
        f"Leading emotion signal: {top_emo['label']} ({top_emo['value']}%)."
    )

    strengths = [
        f"{t['topic']}: {t['count']} mentions ({t['positive_pct']}% positive)"
        for t in topics
        if t["positive_pct"] >= 50
    ][:3]
    if not strengths:
        strengths = [f"{metrics['counts']['POSITIVE']} positive brand mentions captured in {period_label}."]

    risks = [
        f"{c['topic']}: {c['count']} complaint mentions ({c['percentage']}% of issues)"
        for c in complaints[:3]
    ]
    if not risks:
        risks = ["No concentrated complaint spikes detected in the selected window."]

    recommendations: list[str] = []
    if complaint_names:
        recommendations.append(
            f"Prioritize root-cause fixes and support templates for {', '.join(complaint_names[:2])}."
        )
    if pos_topics:
        recommendations.append(
            f"Amplify customer advocacy around {', '.join(pos_topics[:2])} in upcoming brand campaigns."
        )
    recommendations.append(
        f"Risk status is {metrics['risk_level']}. Continue tracking daily sentiment deltas against your alert threshold."
    )

    return {
        "summary": summary,
        "strengths": strengths,
        "risks": risks,
        "recommendations": recommendations,
    }


def _serialize_report(doc: dict[str, Any]) -> dict[str, Any]:
    created_at = doc.get("created_at")
    return {
        "id": str(doc["_id"]),
        "brand": doc.get("brand", ""),
        "period": doc.get("period", "7d"),
        "period_label": doc.get("period_label", "Last 7 Days"),
        "health_score": doc.get("health_score", 0),
        "risk_level": doc.get("risk_level", "Low Risk"),
        "total_records": doc.get("total_records", 0),
        "sentiment_summary": doc.get("sentiment_summary", {}),
        "top_topics": doc.get("top_topics", []),
        "top_complaints": doc.get("top_complaints", []),
        "insights": doc.get("insights", {}),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at or ""),
    }


def get_reports_and_insights(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
) -> dict[str, Any]:
    db = get_database()
    own_brands, _ = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]

    cached = db["business_insights"].find_one(
        {
            "user_id": user["_id"],
            "brand_lower": selected_brand.lower(),
            "period": period,
        },
        sort=[("updated_at", DESCENDING)],
    )
    insight_payload = None
    if cached:
        updated = cached.get("updated_at")
        insight_payload = {
            "brand": cached.get("brand", selected_brand),
            "period": cached.get("period", period),
            "summary": cached.get("summary", ""),
            "strengths": cached.get("strengths", []),
            "risks": cached.get("risks", []),
            "recommendations": cached.get("recommendations", []),
            "updated_at": updated.isoformat() if isinstance(updated, datetime) else str(updated or ""),
        }

    report_docs = list(
        db["business_reports"]
        .find({"user_id": user["_id"]})
        .sort("created_at", DESCENDING)
        .limit(30)
    )

    return {
        "brands": own_brands,
        "selected_brand": selected_brand,
        "period": period,
        "insights": insight_payload,
        "reports": [_serialize_report(r) for r in report_docs],
    }


def refresh_business_insights(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
) -> dict[str, Any]:
    own_brands, _ = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]
    docs, prev_docs, period_label = _query_brand_records(user["_id"], brand=selected_brand, period=period)
    insights = _build_executive_insights(selected_brand, period_label, docs, prev_docs)
    now = datetime.now(timezone.utc)

    db = get_database()
    db["business_insights"].update_one(
        {
            "user_id": user["_id"],
            "brand_lower": selected_brand.lower(),
            "period": period,
        },
        {
            "$set": {
                "user_id": user["_id"],
                "brand": selected_brand,
                "brand_lower": selected_brand.lower(),
                "period": period,
                "updated_at": now,
                **insights,
            }
        },
        upsert=True,
    )

    return {
        "brand": selected_brand,
        "period": period,
        "updated_at": now.isoformat(),
        **insights,
    }


def generate_business_report(
    user: dict[str, Any],
    brand: str | None = None,
    period: str = "7d",
) -> dict[str, Any]:
    own_brands, _ = _available_brands(user)
    selected_brand = (brand or "").strip() or own_brands[0]
    docs, prev_docs, period_label = _query_brand_records(user["_id"], brand=selected_brand, period=period)
    metrics = _compute_health_metrics(docs)
    topics = _compute_topics(docs, prev_docs, limit=10)
    complaints = _compute_complaints(docs)
    insights = _build_executive_insights(selected_brand, period_label, docs, prev_docs)
    now = datetime.now(timezone.utc)

    report_doc: dict[str, Any] = {
        "user_id": user["_id"],
        "brand": selected_brand,
        "period": period,
        "period_label": period_label,
        "health_score": metrics["health_score"],
        "risk_level": metrics["risk_level"],
        "total_records": metrics["total"],
        "sentiment_summary": {
            "positive_pct": metrics["pos_pct"],
            "negative_pct": metrics["neg_pct"],
            "neutral_pct": metrics["neu_pct"],
            "mixed_pct": metrics["mix_pct"],
        },
        "top_topics": topics,
        "top_complaints": complaints,
        "insights": insights,
        "records_snapshot": [
            {
                "date": d.get("date", ""),
                "author": d.get("author", ""),
                "type": d.get("record_type", "tweet"),
                "source": d.get("source_type", "manual_input"),
                "sentiment": d.get("sentiment", "NEUTRAL"),
                "emotion": d.get("dominant_emotion", "Other"),
                "topics": ", ".join(d.get("topics") or []),
                "content": d.get("content", ""),
            }
            for d in docs[:250]
        ],
        "created_at": now,
    }

    res = get_database()["business_reports"].insert_one(report_doc)
    report_doc["_id"] = res.inserted_id
    return _serialize_report(report_doc)


def get_report_download(
    user: dict[str, Any],
    report_id: str,
    fmt: str = "csv",
) -> tuple[str, str, str]:
    if not ObjectId.is_valid(report_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid report ID.")

    doc = get_database()["business_reports"].find_one(
        {"_id": ObjectId(report_id), "user_id": user["_id"]}
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    safe_brand = re.sub(r"[^a-zA-Z0-9_-]+", "-", doc.get("brand", "brand")).strip("-") or "brand"

    if fmt == "xls":
        rows_html = []
        for rec in doc.get("records_snapshot", []):
            rows_html.append(
                "<tr>"
                f"<td>{html.escape(str(rec.get('date', '')))}</td>"
                f"<td>{html.escape(str(rec.get('author', '')))}</td>"
                f"<td>{html.escape(str(rec.get('type', '')))}</td>"
                f"<td>{html.escape(str(rec.get('source', '')))}</td>"
                f"<td>{html.escape(str(rec.get('sentiment', '')))}</td>"
                f"<td>{html.escape(str(rec.get('emotion', '')))}</td>"
                f"<td>{html.escape(str(rec.get('topics', '')))}</td>"
                f"<td>{html.escape(str(rec.get('content', '')))}</td>"
                "</tr>"
            )
        sent = doc.get("sentiment_summary", {})
        xls_body = (
            "<html><head><meta charset='utf-8'></head><body>"
            f"<h2>TweetSense Brand Report: {html.escape(doc.get('brand', ''))} ({html.escape(doc.get('period_label', ''))})</h2>"
            f"<p>Health Score: {doc.get('health_score', 0)}/100 | Risk: {html.escape(doc.get('risk_level', ''))} | "
            f"Records: {doc.get('total_records', 0)} | Positive: {sent.get('positive_pct', 0)}% | "
            f"Negative: {sent.get('negative_pct', 0)}%</p>"
            "<table border='1'><thead><tr>"
            "<th>Date</th><th>Author</th><th>Type</th><th>Source</th><th>Sentiment</th><th>Emotion</th><th>Topics</th><th>Content</th>"
            "</tr></thead><tbody>"
            + "".join(rows_html)
            + "</tbody></table></body></html>"
        )
        return xls_body, "application/vnd.ms-excel", f"tweetsense-{safe_brand}-report.xls"

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    sent = doc.get("sentiment_summary", {})
    writer.writerow(["Brand", doc.get("brand", "")])
    writer.writerow(["Period", doc.get("period_label", "")])
    writer.writerow(["Health Score", f"{doc.get('health_score', 0)}/100"])
    writer.writerow(["Risk Level", doc.get("risk_level", "")])
    writer.writerow(["Total Records", doc.get("total_records", 0)])
    writer.writerow(["Positive %", sent.get("positive_pct", 0)])
    writer.writerow(["Negative %", sent.get("negative_pct", 0)])
    writer.writerow(["Mixed %", sent.get("mixed_pct", 0)])
    writer.writerow(["Neutral %", sent.get("neutral_pct", 0)])
    writer.writerow(["Executive Summary", (doc.get("insights") or {}).get("summary", "")])
    writer.writerow([])
    writer.writerow(["Date", "Author", "Type", "Source", "Sentiment", "Emotion", "Topics", "Content"])
    for rec in doc.get("records_snapshot", []):
        writer.writerow([
            rec.get("date", ""),
            rec.get("author", ""),
            rec.get("type", ""),
            rec.get("source", ""),
            rec.get("sentiment", ""),
            rec.get("emotion", ""),
            rec.get("topics", ""),
            rec.get("content", ""),
        ])
    return buffer.getvalue(), "text/csv", f"tweetsense-{safe_brand}-report.csv"
