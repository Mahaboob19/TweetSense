"""FastAPI routes for Business Intelligence features."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status

from app.core.dependencies import get_current_business_user
from app.schemas.business import (
    BrandImportRequest,
    CompetitorImportRequest,
    OpinionXRayAnalyzeRequest,
    ReportActionRequest,
)
from app.services.business_service import (
    analyze_opinion_xray_text,
    generate_business_report,
    get_brand_analysis,
    get_business_overview,
    get_competitor_comparison,
    get_data_sources_status,
    get_opinion_xray_data,
    get_report_download,
    get_reports_and_insights,
    get_trends_and_insights,
    import_brand_records,
    import_competitor_dataset,
    load_demo_dataset,
    refresh_business_insights,
)

router = APIRouter(
    prefix="/api/v1/business",
    tags=["Business Intelligence"],
)

MAX_CSV_BYTES = 5 * 1024 * 1024


@router.get("/overview")
def business_overview(
    brand: str | None = Query(default=None),
    period: str = Query(default="7d", pattern="^(7d|30d|90d|all)$"),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_business_user),
):
    return get_business_overview(current_user, brand=brand, period=period, search=search)


@router.get("/brand-analysis")
def brand_analysis(
    brand: str | None = Query(default=None),
    period: str = Query(default="7d", pattern="^(7d|30d|90d|all)$"),
    sentiment: str = Query(default="all"),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_business_user),
):
    return get_brand_analysis(
        current_user,
        brand=brand,
        period=period,
        sentiment=sentiment,
        search=search,
    )


@router.get("/opinion-xray")
def opinion_xray_records(
    brand: str | None = Query(default=None),
    record_id: str | None = Query(default=None),
    current_user: dict = Depends(get_current_business_user),
):
    return get_opinion_xray_data(current_user, brand=brand, record_id=record_id)


@router.post("/opinion-xray/analyze")
def opinion_xray_analyze(
    payload: OpinionXRayAnalyzeRequest,
    current_user: dict = Depends(get_current_business_user),
):
    return analyze_opinion_xray_text(
        user=current_user,
        content=payload.content,
        brand_name=payload.brand_name,
        include_in_brand_analytics=payload.include_in_brand_analytics,
    )


@router.get("/competitors")
def competitor_comparison(
    your_brand: str | None = Query(default=None),
    comp_a: str | None = Query(default=None),
    comp_b: str | None = Query(default=None),
    period: str = Query(default="7d", pattern="^(7d|30d|90d|all)$"),
    current_user: dict = Depends(get_current_business_user),
):
    return get_competitor_comparison(
        current_user,
        your_brand=your_brand,
        comp_a=comp_a,
        comp_b=comp_b,
        period=period,
    )


@router.post("/competitors/import", status_code=status.HTTP_201_CREATED)
def import_competitor(
    payload: CompetitorImportRequest,
    current_user: dict = Depends(get_current_business_user),
):
    return import_competitor_dataset(
        user=current_user,
        brand_name=payload.brand_name,
        content=payload.content,
        record_type=payload.record_type,
    )


@router.get("/trends")
def trends_insights(
    brand: str | None = Query(default=None),
    period: str = Query(default="7d", pattern="^(7d|30d|90d|all)$"),
    sentiment: str = Query(default="all"),
    topic: str | None = Query(default=None),
    current_user: dict = Depends(get_current_business_user),
):
    return get_trends_and_insights(
        current_user,
        brand=brand,
        period=period,
        sentiment=sentiment,
        topic=topic,
    )


@router.get("/data-sources")
def data_sources(
    current_user: dict = Depends(get_current_business_user),
):
    return get_data_sources_status(current_user)


@router.post("/data-sources/import", status_code=status.HTTP_201_CREATED)
def import_manual_records(
    payload: BrandImportRequest,
    current_user: dict = Depends(get_current_business_user),
):
    return import_brand_records(
        user=current_user,
        brand=payload.brand,
        content=payload.content,
        record_type=payload.record_type,
        source_type="manual_input",
        author=payload.author,
    )


@router.post("/data-sources/upload-csv", status_code=status.HTTP_201_CREATED)
async def import_csv_records(
    file: UploadFile = File(...),
    brand: str = Form(...),
    record_type: str = Form(default="comment"),
    current_user: dict = Depends(get_current_business_user),
):
    filename = (file.filename or "").lower()
    if not filename.endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .csv files are supported.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) > MAX_CSV_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file must be smaller than 5 MB.",
        )

    try:
        decoded = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        decoded = raw_bytes.decode("latin-1", errors="replace")

    if not decoded.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded CSV file is empty.",
        )

    safe_type = record_type if record_type in {"tweet", "comment", "review"} else "comment"
    return import_brand_records(
        user=current_user,
        brand=brand,
        content=decoded,
        record_type=safe_type,
        source_type="csv_upload",
    )


@router.post("/data-sources/load-demo", status_code=status.HTTP_201_CREATED)
def seed_demo_data(
    current_user: dict = Depends(get_current_business_user),
):
    return load_demo_dataset(current_user)


@router.get("/reports")
def list_reports(
    brand: str | None = Query(default=None),
    period: str = Query(default="7d", pattern="^(7d|30d|90d|all)$"),
    current_user: dict = Depends(get_current_business_user),
):
    return get_reports_and_insights(current_user, brand=brand, period=period)


@router.post("/reports/refresh-insights")
def refresh_insights(
    payload: ReportActionRequest,
    current_user: dict = Depends(get_current_business_user),
):
    return refresh_business_insights(current_user, brand=payload.brand, period=payload.period)


@router.post("/reports/generate", status_code=status.HTTP_201_CREATED)
def generate_report(
    payload: ReportActionRequest,
    current_user: dict = Depends(get_current_business_user),
):
    return generate_business_report(current_user, brand=payload.brand, period=payload.period)


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: str,
    format: str = Query(default="csv", pattern="^(csv|xls)$"),
    current_user: dict = Depends(get_current_business_user),
):
    body, media_type, filename = get_report_download(current_user, report_id, fmt=format)
    return Response(
        content=body,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
