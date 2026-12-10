"""Comprehensive backend unit and integration tests for TweetSense."""

import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

# Use an isolated test database before importing app modules
os.environ["DATABASE_NAME"] = "tweetsense_test_db"

from app.database.connection import get_database  # noqa: E402
from app.main import app  # noqa: E402
from app.services.sentiment_engine import (  # noqa: E402
    analyze_long_post,
    analyze_multiple_comments,
    analyze_single_post,
    parse_csv_or_text_comments,
)


@pytest.fixture(scope="module")
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        db = get_database()
        for coll in [
            "users",
            "analyses",
            "notifications",
            "assistant_chats",
            "password_resets",
            "brand_records",
            "business_reports",
            "business_insights",
        ]:
            db[coll].delete_many({})
        yield test_client
        for coll in [
            "users",
            "analyses",
            "notifications",
            "assistant_chats",
            "password_resets",
            "brand_records",
            "business_reports",
            "business_insights",
        ]:
            db[coll].delete_many({})


# ==========================================
# UNIT TESTS: NLP SENTIMENT ENGINE
# ==========================================

def test_sentiment_engine_single_mixed_and_negation():
    mixed_text = (
        "The camera quality is excellent and the display is beautiful. "
        "However, the phone gets slightly warm and the price is too high."
    )
    res = analyze_single_post(mixed_text)
    assert res["sentiment"] == "MIXED"
    assert len(res["aspects"]) >= 2
    assert sum(e["value"] for e in res["emotions"]) == 100

    negated = analyze_single_post("The support was not good and not helpful at all.")
    assert negated["sentiment"] == "NEGATIVE"


def test_sentiment_engine_long_post_paragraphs():
    long_text = (
        "The camera quality is excellent and battery lasts all day.\n\n"
        "However, the pricing is too expensive and delivery was delayed."
    )
    res = analyze_long_post(long_text)
    assert res["sentiment"] == "MIXED"
    assert len(res["paragraphs"]) == 2
    assert res["paragraphs"][0]["sentiment"] == "POSITIVE"
    assert res["paragraphs"][1]["sentiment"] == "NEGATIVE"
    assert len(res["opinion_xray"]) >= 2


def test_sentiment_engine_csv_parsing_and_batch():
    csv_raw = (
        "id,comment,user\n"
        "1,The product quality is excellent and delivery was very fast.,alice\n"
        "2,The battery life is disappointing and terrible.,bob\n"
        "3,Great design overall but the price is too high.,carol\n"
    )
    parsed = parse_csv_or_text_comments(csv_raw)
    assert len(parsed) == 3

    batch = analyze_multiple_comments(parsed, raw_content=csv_raw, source="CSV Upload")
    assert batch["metrics"]["total_comments"] == 3
    assert batch["metrics"]["positive_count"] == 1
    assert batch["metrics"]["negative_count"] == 1
    assert batch["metrics"]["mixed_count"] == 1


# ==========================================
# INTEGRATION TESTS: FULL API LIFECYCLE
# ==========================================

def test_health_endpoints(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    db_res = client.get("/api/v1/health/database")
    assert db_res.status_code == 200
    assert db_res.json()["status"] == "connected"
    assert db_res.json()["database"] == "tweetsense_test_db"


def test_full_personal_and_business_user_workflow(client: TestClient):
    # 1. Register personal user
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "account_type": "personal",
            "full_name": "Alice Tester",
            "username": "alicetester",
            "email": "alice@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert reg_res.status_code == 201
    assert reg_res.json()["account_type"] == "personal"

    # Duplicate conflict
    dup_res = client.post(
        "/api/v1/auth/register",
        json={
            "account_type": "personal",
            "full_name": "Alice Duplicate",
            "username": "alicetester",
            "email": "alice@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert dup_res.status_code == 409

    # 2. Register & login business user
    biz_reg = client.post(
        "/api/v1/auth/register",
        json={
            "account_type": "business",
            "company_name": "Acme Corp",
            "industry": "Technology & SaaS",
            "contact_number": "+1 555-0199",
            "full_name": "Bob Manager",
            "email": "bob@acme.com",
            "password": "BizPassword123!",
            "confirm_password": "BizPassword123!",
        },
    )
    assert biz_reg.status_code == 201

    biz_login = client.post(
        "/api/v1/auth/login",
        json={
            "account_type": "business",
            "email": "bob@acme.com",
            "password": "BizPassword123!",
        },
    )
    assert biz_login.status_code == 200
    biz_token = biz_login.json()["access_token"]
    assert biz_login.json()["user"]["company_name"] == "Acme Corp"

    # 3. Login personal user
    login_res = client.post(
        "/api/v1/auth/login",
        json={
            "account_type": "personal",
            "identifier": "alicetester",
            "password": "Password123!",
        },
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 4. Profile, preferences, and password update
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["username"] == "alicetester"

    prof_res = client.put(
        "/api/v1/users/profile",
        headers=headers,
        json={"full_name": "Alice Updated"},
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["user"]["full_name"] == "Alice Updated"

    pref_res = client.put(
        "/api/v1/users/preferences",
        headers=headers,
        json={
            "language": "hi",
            "theme": "dark",
            "negativeThreshold": 10,
            "notifications": {
                "brandMentions": True,
                "negativeSpike": True,
                "trendingTopics": False,
                "reputationWarnings": True,
                "aiInsights": True,
            },
        },
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["preferences"]["language"] == "hi"

    # 5. Forgot & reset password flow
    forgot = client.post(
        "/api/v1/auth/forgot-password",
        json={"account_type": "personal", "email": "alice@example.com"},
    )
    assert forgot.status_code == 200
    reset_token = forgot.json()["reset_token"]
    assert reset_token

    reset = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "NewPassword456!",
            "confirm_password": "NewPassword456!",
        },
    )
    assert reset.status_code == 200

    # Login with new password
    relogin = client.post(
        "/api/v1/auth/login",
        json={
            "account_type": "personal",
            "identifier": "alice@example.com",
            "password": "NewPassword456!",
        },
    )
    assert relogin.status_code == 200
    headers = {"Authorization": f"Bearer {relogin.json()['access_token']}"}

    # 6. Run Single, Long, and Multiple + CSV upload analyses
    single = client.post(
        "/api/v1/analyses/single",
        headers=headers,
        json={
            "title": "Launch Tweet",
            "content": "Super excited! The new workflow builder is incredible and very fast!",
        },
    )
    assert single.status_code == 201
    single_id = single.json()["id"]
    assert single.json()["sentiment"] == "POSITIVE"

    long_post = client.post(
        "/api/v1/analyses/long",
        headers=headers,
        json={
            "title": "Phone Review",
            "content": (
                "The camera quality is excellent and the display is beautiful.\n\n"
                "However, the battery drains fast and customer support is awful."
            ),
        },
    )
    assert long_post.status_code == 201
    long_id = long_post.json()["id"]
    assert long_post.json()["sentiment"] == "MIXED"
    assert len(long_post.json()["paragraphs"]) == 2

    csv_bytes = (
        b"comment\n"
        b"Worst delivery delay ever and terrible support!\n"
        b"Battery is disappointing and broken.\n"
    )
    csv_res = client.post(
        "/api/v1/analyses/multiple/upload-csv",
        headers=headers,
        files={"file": ("feedback.csv", csv_bytes, "text/csv")},
        data={"title": "Negative Spike Batch"},
    )
    assert csv_res.status_code == 201
    csv_id = csv_res.json()["id"]
    assert csv_res.json()["sentiment"] == "NEGATIVE"
    assert csv_res.json()["metrics"]["total_comments"] == 2

    # 7. History filtering & export
    hist = client.get("/api/v1/analyses?sentiment=NEGATIVE", headers=headers)
    assert hist.status_code == 200
    assert hist.json()["total"] == 1
    assert hist.json()["items"][0]["id"] == csv_id

    detail = client.get(f"/api/v1/analyses/{long_id}", headers=headers)
    assert detail.status_code == 200
    assert len(detail.json()["aspects"]) >= 1

    export_csv = client.get(f"/api/v1/analyses/{csv_id}/export?format=csv", headers=headers)
    assert export_csv.status_code == 200
    assert "text/csv" in export_csv.headers["content-type"]

    # Ownership isolation: business user cannot access personal user's analysis
    biz_headers = {"Authorization": f"Bearer {biz_token}"}
    forbidden_check = client.get(f"/api/v1/analyses/{single_id}", headers=biz_headers)
    assert forbidden_check.status_code == 404

    # 8. Dashboard overview
    overview = client.get("/api/v1/dashboard/overview", headers=headers)
    assert overview.status_code == 200
    ov_data = overview.json()
    assert ov_data["stats"]["total_analyses"] == 3
    assert len(ov_data["recent_analyses"]) == 3
    assert ov_data["unread_notifications"] >= 1

    # 9. Notifications
    notifs = client.get("/api/v1/notifications", headers=headers)
    assert notifs.status_code == 200
    assert notifs.json()["unread_count"] >= 1

    read_all = client.put("/api/v1/notifications/read-all", headers=headers)
    assert read_all.status_code == 200

    # 10. AI Assistant
    chat = client.post(
        "/api/v1/assistant/chat",
        headers=headers,
        json={
            "message": "What are the negative drivers in this review?",
            "analysis_id": long_id,
        },
    )
    assert chat.status_code == 200
    conv_id = chat.json()["conversation"]["id"]
    assert len(chat.json()["conversation"]["messages"]) == 2

    follow_up = client.post(
        "/api/v1/assistant/chat",
        headers=headers,
        json={
            "message": "What actions do you recommend?",
            "conversation_id": conv_id,
        },
    )
    assert follow_up.status_code == 200
    assert len(follow_up.json()["conversation"]["messages"]) == 4

    # 11. Delete analysis permanently
    del_res = client.delete(f"/api/v1/analyses/{single_id}", headers=headers)
    assert del_res.status_code == 200
    after_del = client.get(f"/api/v1/analyses/{single_id}", headers=headers)
    assert after_del.status_code == 404

    # 12. Personal user is blocked from Business-only endpoints
    forbidden_biz = client.get("/api/v1/business/overview", headers=headers)
    assert forbidden_biz.status_code == 403

    # 13. Business Intelligence workflow (demo, overview, brand analysis, xray, competitors, trends, reports)
    demo_res = client.post("/api/v1/business/data-sources/load-demo", headers=biz_headers)
    assert demo_res.status_code == 201
    assert demo_res.json()["inserted_count"] >= 20

    biz_ov = client.get("/api/v1/business/overview?period=7d", headers=biz_headers)
    assert biz_ov.status_code == 200
    assert biz_ov.json()["selected_brand"] == "Acme Corp"
    assert biz_ov.json()["kpis"]["total_mentions"] >= 15

    brand_an = client.get("/api/v1/business/brand-analysis?period=7d", headers=biz_headers)
    assert brand_an.status_code == 200
    assert brand_an.json()["health_score"]["score"] > 0
    assert len(brand_an.json()["records"]) >= 10

    xray = client.post(
        "/api/v1/business/opinion-xray/analyze",
        headers=biz_headers,
        json={
            "content": "The interface is amazing, however delivery took too long.",
            "include_in_brand_analytics": True,
        },
    )
    assert xray.status_code == 200
    assert xray.json()["sentiment"] == "MIXED"
    assert xray.json()["saved_record"] is not None

    comp_imp = client.post(
        "/api/v1/business/competitors/import",
        headers=biz_headers,
        json={
            "brand_name": "RivalX",
            "content": "RivalX support is terrible and buggy.\nRivalX delivery is super slow.",
        },
    )
    assert comp_imp.status_code == 201
    assert comp_imp.json()["imported_count"] == 2

    comp_res = client.get(
        "/api/v1/business/competitors?your_brand=Acme%20Corp&comp_a=RivalX&comp_b=Brand%20C",
        headers=biz_headers,
    )
    assert comp_res.status_code == 200
    assert len(comp_res.json()["comparison"]) == 3

    trends = client.get("/api/v1/business/trends?period=7d", headers=biz_headers)
    assert trends.status_code == 200
    assert len(trends.json()["top_topics"]) >= 3

    insights_ref = client.post(
        "/api/v1/business/reports/refresh-insights",
        headers=biz_headers,
        json={"brand": "Acme Corp", "period": "7d"},
    )
    assert insights_ref.status_code == 200
    assert insights_ref.json()["summary"]

    rep_gen = client.post(
        "/api/v1/business/reports/generate",
        headers=biz_headers,
        json={"brand": "Acme Corp", "period": "7d"},
    )
    assert rep_gen.status_code == 201
    rep_id = rep_gen.json()["id"]

    dl_csv = client.get(f"/api/v1/business/reports/{rep_id}/download?format=csv", headers=biz_headers)
    assert dl_csv.status_code == 200
    assert "text/csv" in dl_csv.headers["content-type"]

    dl_xls = client.get(f"/api/v1/business/reports/{rep_id}/download?format=xls", headers=biz_headers)
    assert dl_xls.status_code == 200
    assert "application/vnd.ms-excel" in dl_xls.headers["content-type"]
