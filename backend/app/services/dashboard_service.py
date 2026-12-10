"""Dashboard overview aggregation service driven by MongoDB analyses."""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from typing import Any

from pymongo import DESCENDING

from app.database.connection import get_database
from app.services.analysis_service import serialize_analysis
from app.services.sentiment_engine import EMOTION_META


def get_dashboard_overview(user: dict[str, Any], search: str | None = None) -> dict[str, Any]:
    database = get_database()
    analyses_coll = database["analyses"]
    user_id = user["_id"]

    query: dict[str, Any] = {"user_id": user_id}
    if search and search.strip():
        escaped = re.escape(search.strip())
        regex = {"$regex": escaped, "$options": "i"}
        query["$or"] = [
            {"title": regex},
            {"content": regex},
            {"source": regex},
            {"summary": regex},
        ]

    docs = list(analyses_coll.find(query).sort("created_at", DESCENDING))
    total = len(docs)

    sentiment_counts = Counter({"POSITIVE": 0, "NEGATIVE": 0, "NEUTRAL": 0, "MIXED": 0})
    emotion_totals: dict[str, float] = defaultdict(float)
    aspect_agg: dict[str, dict[str, int]] = {}

    for doc in docs:
        sent = doc.get("sentiment", "NEUTRAL")
        if sent in sentiment_counts:
            sentiment_counts[sent] += 1
        else:
            sentiment_counts["NEUTRAL"] += 1

        for emo in doc.get("emotions", []):
            label = emo.get("label")
            if label in EMOTION_META:
                emotion_totals[label] += float(emo.get("value", 0))

        for asp in doc.get("aspects", []):
            name = asp.get("aspect")
            if not name:
                continue
            entry = aspect_agg.setdefault(name, {"mentions": 0, "positive": 0, "negative": 0})
            entry["mentions"] += int(asp.get("mentions", 1))
            entry["positive"] += int(asp.get("positive", 0))
            entry["negative"] += int(asp.get("negative", 0))

    if total > 0:
        pos_pct = round((sentiment_counts["POSITIVE"] / total) * 100)
        neg_pct = round((sentiment_counts["NEGATIVE"] / total) * 100)
        neu_pct = round((sentiment_counts["NEUTRAL"] / total) * 100)
        mix_pct = max(0, 100 - pos_pct - neg_pct - neu_pct)
    else:
        pos_pct = neg_pct = neu_pct = mix_pct = 0

    sentiment_distribution = [
        {"label": "Positive", "value": pos_pct, "count": sentiment_counts["POSITIVE"], "color": "#10b981"},
        {"label": "Negative", "value": neg_pct, "count": sentiment_counts["NEGATIVE"], "color": "#f43f5e"},
        {"label": "Neutral", "value": neu_pct, "count": sentiment_counts["NEUTRAL"], "color": "#818cf8"},
        {"label": "Mixed", "value": mix_pct, "count": sentiment_counts["MIXED"], "color": "#f59e0b"},
    ]

    if total > 0:
        emotion_distribution = [
            {
                "label": label,
                "emoji": meta["emoji"],
                "value": round(emotion_totals[label] / total),
                "color": meta["color"],
            }
            for label, meta in EMOTION_META.items()
        ]
    else:
        emotion_distribution = [
            {"label": label, "emoji": meta["emoji"], "value": 0, "color": meta["color"]}
            for label, meta in EMOTION_META.items()
        ]

    recent_analyses = [
        {
            "id": str(doc["_id"]),
            "title": doc.get("title", "Untitled Analysis"),
            "type": doc.get("type", "single_post"),
            "date": f"{doc.get('date', '')} · {doc.get('time', '')}".strip(" ·"),
            "sentiment": doc.get("sentiment", "NEUTRAL"),
            "dominant_emotion": doc.get("dominant_emotion", "Other"),
            "confidence": doc.get("confidence", 0.0),
        }
        for doc in docs[:5]
    ]

    top_aspects = sorted(
        [
            {"aspect": k, **v}
            for k, v in aspect_agg.items()
        ],
        key=lambda item: -item["mentions"],
    )[:6]

    insights = _build_personal_insights(
        total=total,
        counts=sentiment_counts,
        pos_pct=pos_pct,
        neg_pct=neg_pct,
        emotion_distribution=emotion_distribution,
        top_aspects=top_aspects,
    )

    unread_notifications = database["notifications"].count_documents(
        {"user_id": user_id, "is_read": False}
    )

    return {
        "stats": {
            "total_analyses": total,
            "positive_percentage": pos_pct,
            "negative_percentage": neg_pct,
            "neutral_percentage": neu_pct,
            "mixed_percentage": mix_pct,
            "positive_count": sentiment_counts["POSITIVE"],
            "negative_count": sentiment_counts["NEGATIVE"],
            "neutral_count": sentiment_counts["NEUTRAL"],
            "mixed_count": sentiment_counts["MIXED"],
        },
        "sentiment_distribution": sentiment_distribution,
        "emotion_distribution": emotion_distribution,
        "recent_analyses": recent_analyses,
        "top_aspects": top_aspects,
        "insights": insights,
        "unread_notifications": unread_notifications,
    }


def _build_personal_insights(
    total: int,
    counts: Counter[str],
    pos_pct: int,
    neg_pct: int,
    emotion_distribution: list[dict[str, Any]],
    top_aspects: list[dict[str, int | str]],
) -> list[str]:
    if total == 0:
        return [
            "No analyses recorded yet. Submit a tweet, long review, or CSV batch to generate live insights.",
            "TweetSense automatically tracks aspect polarity, 6-emotion breakdowns, and negative sentiment spikes.",
            "Once you run your first analysis, personalized recommendations will appear here.",
        ]

    insights: list[str] = [
        f"You have completed {total} sentiment {'analysis' if total == 1 else 'analyses'} stored in your workspace."
    ]

    if counts["MIXED"] > 0:
        insights.append(
            f"{counts['MIXED']} of your analyzed {'post' if counts['MIXED'] == 1 else 'posts'} contained mixed positive and negative aspects."
        )

    dominant_sent = max(["POSITIVE", "NEGATIVE", "MIXED", "NEUTRAL"], key=lambda s: counts[s])
    if dominant_sent == "POSITIVE":
        insights.append(f"Positive sentiment leads your history at {pos_pct}%.")
    elif dominant_sent == "NEGATIVE":
        insights.append(f"Negative sentiment accounts for {neg_pct}% of your analyses — review pain points closely.")
    else:
        insights.append(f"{dominant_sent.title()} sentiment is currently the most frequent pattern across your analyses.")

    top_emo = max(emotion_distribution, key=lambda item: item["value"])
    if top_emo["value"] > 0:
        insights.append(
            f"Top detected emotion across your content is {top_emo['label']} {top_emo['emoji']} ({top_emo['value']}% average)."
        )

    if top_aspects:
        leading = top_aspects[0]
        insights.append(
            f'Most discussed aspect is "{leading["aspect"]}" ({leading["mentions"]} mention(s)).'
        )

    return insights[:4]
