"""Context-aware AI Assistant service grounded in the user's MongoDB analyses."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING

from app.database.connection import get_database
from app.services.dashboard_service import get_dashboard_overview


def create_assistant_indexes():
    """Create indexes for AI assistant conversations."""
    chats = get_database()["assistant_chats"]
    chats.create_index([("user_id", 1), ("updated_at", DESCENDING)])


def _serialize_chat(doc: dict[str, Any], include_messages: bool = True) -> dict[str, Any]:
    updated = doc.get("updated_at")
    created = doc.get("created_at")
    payload: dict[str, Any] = {
        "id": str(doc["_id"]),
        "title": doc.get("title", "New Conversation"),
        "analysis_id": str(doc["analysis_id"]) if doc.get("analysis_id") else None,
        "message_count": len(doc.get("messages", [])),
        "created_at": created.isoformat() if isinstance(created, datetime) else str(created or ""),
        "updated_at": updated.isoformat() if isinstance(updated, datetime) else str(updated or ""),
    }
    if include_messages:
        payload["messages"] = doc.get("messages", [])
    return payload


def _generate_grounded_reply(
    user: dict[str, Any],
    question: str,
    target_analysis: dict[str, Any] | None,
) -> tuple[str, list[str]]:
    """Generate a thorough, data-grounded response from the user's real analyses."""
    q = question.lower()

    if target_analysis:
        title = target_analysis.get("title", "Selected Analysis")
        sentiment = target_analysis.get("sentiment", "NEUTRAL")
        polarity = target_analysis.get("polarity", 0.0)
        conf_pct = round(float(target_analysis.get("confidence", 0.0)) * 100)
        dom_emo = target_analysis.get("dominant_emotion", "Other")
        aspects = target_analysis.get("aspects", [])
        keywords = target_analysis.get("keywords", [])
        comments = target_analysis.get("comments", [])
        paragraphs = target_analysis.get("paragraphs", [])

        pos_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "POSITIVE"]
        neg_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "NEGATIVE"]
        mix_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "MIXED"]

        lines: list[str] = []

        if any(word in q for word in ["aspect", "camera", "battery", "price", "support", "feature", "weak", "pain", "problem", "issue", "neg"]):
            lines.append(f'**Aspect & Pain-Point Breakdown for "{title}"**:')
            if pos_aspects:
                lines.append(f"- **Strengths**: {', '.join(pos_aspects)}")
            if neg_aspects:
                lines.append(f"- **Negative / Risk Areas**: {', '.join(neg_aspects)}")
            if mix_aspects:
                lines.append(f"- **Mixed Reactions**: {', '.join(mix_aspects)}")
            if not aspects:
                neg_terms = [k["term"] for k in keywords if k.get("sentiment") == "NEGATIVE"]
                lines.append(
                    f"- No predefined product aspect matched directly. Key negative signals: {', '.join(neg_terms) if neg_terms else 'none detected'}."
                )
        elif any(word in q for word in ["emotion", "feel", "mood", "tone"]):
            emos = ", ".join(
                f"{e['label']} ({e['value']}%)"
                for e in target_analysis.get("emotions", [])
                if e.get("value", 0) > 0
            )
            lines.append(
                f'**Emotion Profile for "{title}"**: Dominant emotion is **{dom_emo}**. Breakdown: {emos}.'
            )
        elif any(word in q for word in ["recommend", "improve", "action", "next", "fix", "suggest"]):
            lines.append(f'**Recommended Actions for "{title}"**:')
            if neg_aspects:
                lines.append(f"- Prioritize addressing concerns around **{', '.join(neg_aspects)}**.")
            if pos_aspects:
                lines.append(f"- Highlight **{', '.join(pos_aspects)}** in messaging since audience response is positive.")
            if comments:
                neg_count = sum(1 for c in comments if c["sentiment"] == "NEGATIVE")
                lines.append(
                    f"- Review the {neg_count} negative comment(s) out of {len(comments)} to identify specific customer follow-ups."
                )
            if len(lines) == 1:
                lines.append(f"- Maintain consistency; sentiment is currently **{sentiment}** ({conf_pct}% confidence).")
        else:
            lines.append(
                f'**Analysis Summary for "{title}"**: Overall sentiment is **{sentiment}** '
                f"(polarity `{polarity:+.2f}`, confidence `{conf_pct}%`), with **{dom_emo}** as the leading emotion."
            )
            if target_analysis.get("summary"):
                lines.append(f"\n{target_analysis['summary']}")
            if pos_aspects or neg_aspects:
                lines.append(
                    f"\n- Positive aspects: {', '.join(pos_aspects) if pos_aspects else 'None'}"
                    f"\n- Negative aspects: {', '.join(neg_aspects) if neg_aspects else 'None'}"
                )
            if paragraphs:
                lines.append(f"- Evaluated across **{len(paragraphs)}** paragraph(s).")
            if comments:
                lines.append(f"- Evaluated across **{len(comments)}** individual comment(s).")

        suggestions = [
            f'What are the main negative drivers in "{title}"?',
            f'What actions do you recommend for "{title}"?',
            "How does this compare with my overall dashboard?",
        ]
        return "\n".join(lines), suggestions

    # Global dashboard-grounded response
    overview = get_dashboard_overview(user)
    stats = overview["stats"]
    total = stats["total_analyses"]

    if total == 0 and user.get("account_type") == "business":
        from app.services.business_service import get_business_overview

        biz = get_business_overview(user, period="all")
        kpis = biz["kpis"]
        if kpis["total_mentions"] > 0:
            topics_str = ", ".join(
                f"{t['topic']} ({t['count']})" for t in biz.get("trending_topics", [])[:4]
            )
            reply = (
                f"Here is your live **{biz['selected_brand']}** Brand Intelligence snapshot across **{kpis['total_mentions']}** monitored records:\n"
                f"- **Brand Health Score**: {kpis['health_score']}/100 ({kpis['health_status']})\n"
                f"- **Positive Sentiment**: {kpis['positive_pct']}% ({kpis['positive_count']} records)\n"
                f"- **Issues Detected**: {kpis['issues_detected']} ({kpis['negative_pct']}% negative, {kpis['mixed_pct']}% mixed)\n"
                f"- **Risk Status**: {biz['risk_monitor']['level']}\n"
                f"- **Top Topics**: {topics_str or 'General Feedback'}"
            )
            suggestions = [
                f"What are the main risks for {biz['selected_brand']}?",
                "Which topics have the most negative mentions?",
                "What improvements should I prioritize?",
            ]
            return reply, suggestions

    if total == 0:
        reply = (
            "You haven't saved any sentiment analyses yet. "
            "Try analyzing a tweet, long review, or CSV batch first — then ask me about sentiment trends, "
            "top customer pain points, emotion spikes, or recommended actions!"
        )
        suggestions = [
            "How do I analyze a CSV of customer comments?",
            "What does Mixed sentiment mean?",
        ]
        return reply, suggestions

    top_aspects = overview.get("top_aspects", [])
    emotions = overview.get("emotion_distribution", [])
    recent = overview.get("recent_analyses", [])

    if any(word in q for word in ["negative", "risk", "spike", "problem", "issue", "pain", "bad", "worst"]):
        neg_aspects = [a["aspect"] for a in top_aspects if a.get("negative", 0) > 0]
        reply_parts = [
            f"Across your **{total}** recorded analyses, **{stats['negative_percentage']}%** ({stats['negative_count']}) are Negative and **{stats['mixed_percentage']}%** ({stats['mixed_count']}) are Mixed.",
        ]
        if neg_aspects:
            reply_parts.append(f"- Aspects receiving negative mentions: **{', '.join(neg_aspects)}**.")
        else:
            reply_parts.append("- No recurring negative aspects have been flagged yet.")
        threshold = (user.get("preferences") or {}).get("negativeThreshold", 15)
        if stats["negative_percentage"] >= threshold:
            reply_parts.append(
                f"- Alert status: Your negative rate ({stats['negative_percentage']}%) is at or above your configured spike threshold ({threshold}%)."
            )
        reply = "\n".join(reply_parts)
    elif any(word in q for word in ["emotion", "happy", "angry", "sad", "excited", "fear"]):
        sorted_emo = sorted(emotions, key=lambda e: -e["value"])
        emo_summary = ", ".join(f"{e['label']} {e['emoji']} ({e['value']}%)" for e in sorted_emo[:4])
        reply = f"Across your {total} analyses, your average emotion profile is led by: {emo_summary}."
    elif any(word in q for word in ["aspect", "topic", "theme", "strength", "recommend", "improve"]):
        if top_aspects:
            aspect_lines = [
                f"- **{a['aspect']}**: {a['mentions']} mention(s) ({a['positive']} positive, {a['negative']} negative)"
                for a in top_aspects[:5]
            ]
            reply = "Here are the top aspects discussed across your analyses:\n" + "\n".join(aspect_lines)
        else:
            reply = (
                f"You have {total} analyses ({stats['positive_percentage']}% positive, {stats['negative_percentage']}% negative). "
                "Analyze product reviews or customer feedback to populate aspect-level breakdowns."
            )
    else:
        recent_titles = ", ".join(f'"{r["title"]}" ({r["sentiment"]})' for r in recent[:3])
        reply = (
            f"Here is your live TweetSense intelligence snapshot across **{total}** analyses:\n"
            f"- **Positive**: {stats['positive_percentage']}% ({stats['positive_count']})\n"
            f"- **Mixed**: {stats['mixed_percentage']}% ({stats['mixed_count']})\n"
            f"- **Negative**: {stats['negative_percentage']}% ({stats['negative_count']})\n"
            f"- **Neutral**: {stats['neutral_percentage']}% ({stats['neutral_count']})\n"
            f"- **Recent**: {recent_titles}"
        )

    suggestions = [
        "Which aspects have the most negative mentions?",
        "Summarize my emotion trends",
        "What improvements should I prioritize?",
    ]
    return reply, suggestions


def handle_assistant_chat(
    user: dict[str, Any],
    message: str,
    conversation_id: str | None = None,
    analysis_id: str | None = None,
) -> dict[str, Any]:
    database = get_database()
    chats = database["assistant_chats"]
    user_id = user["_id"]
    now = datetime.now(timezone.utc)

    target_analysis: dict[str, Any] | None = None
    target_analysis_oid: ObjectId | None = None

    if analysis_id:
        if not ObjectId.is_valid(analysis_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid analysis ID.",
            )
        target_analysis = database["analyses"].find_one(
            {"_id": ObjectId(analysis_id), "user_id": user_id}
        )
        if not target_analysis:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced analysis not found.",
            )
        target_analysis_oid = target_analysis["_id"]

    chat_doc: dict[str, Any] | None = None
    if conversation_id:
        if not ObjectId.is_valid(conversation_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid conversation ID.",
            )
        chat_doc = chats.find_one({"_id": ObjectId(conversation_id), "user_id": user_id})
        if not chat_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )
        if not target_analysis and chat_doc.get("analysis_id"):
            target_analysis = database["analyses"].find_one(
                {"_id": chat_doc["analysis_id"], "user_id": user_id}
            )
            target_analysis_oid = chat_doc.get("analysis_id")

    reply_text, suggestions = _generate_grounded_reply(user, message, target_analysis)

    user_msg = {
        "role": "user",
        "content": message,
        "timestamp": now.isoformat(),
    }
    assistant_msg = {
        "role": "assistant",
        "content": reply_text,
        "suggestions": suggestions,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    if chat_doc:
        chats.update_one(
            {"_id": chat_doc["_id"]},
            {
                "$push": {"messages": {"$each": [user_msg, assistant_msg]}},
                "$set": {"updated_at": now},
            },
        )
        updated = chats.find_one({"_id": chat_doc["_id"]})
        return {
            "conversation": _serialize_chat(updated, include_messages=True),
            "reply": assistant_msg,
        }

    title = (
        f"Ask AI: {target_analysis['title']}"[:80]
        if target_analysis
        else message[:60]
    )
    new_doc: dict[str, Any] = {
        "user_id": user_id,
        "title": title,
        "analysis_id": target_analysis_oid,
        "messages": [user_msg, assistant_msg],
        "created_at": now,
        "updated_at": now,
    }
    res = chats.insert_one(new_doc)
    new_doc["_id"] = res.inserted_id
    return {
        "conversation": _serialize_chat(new_doc, include_messages=True),
        "reply": assistant_msg,
    }


def list_assistant_conversations(user_id: ObjectId, limit: int = 20) -> dict[str, Any]:
    docs = list(
        get_database()["assistant_chats"]
        .find({"user_id": user_id})
        .sort("updated_at", DESCENDING)
        .limit(limit)
    )
    return {"items": [_serialize_chat(d, include_messages=False) for d in docs]}


def get_assistant_conversation(user_id: ObjectId, conversation_id: str) -> dict[str, Any]:
    if not ObjectId.is_valid(conversation_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid conversation ID.",
        )
    doc = get_database()["assistant_chats"].find_one(
        {"_id": ObjectId(conversation_id), "user_id": user_id}
    )
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    return _serialize_chat(doc, include_messages=True)


def delete_assistant_conversation(user_id: ObjectId, conversation_id: str) -> dict[str, str]:
    if not ObjectId.is_valid(conversation_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid conversation ID.",
        )
    res = get_database()["assistant_chats"].delete_one(
        {"_id": ObjectId(conversation_id), "user_id": user_id}
    )
    if res.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    return {"message": "Conversation deleted."}
