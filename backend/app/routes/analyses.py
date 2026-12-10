"""FastAPI routes for sentiment analysis and history management."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status

from app.core.dependencies import get_current_user
from app.schemas.analysis import (
    LongAnalysisRequest,
    MultipleAnalysisRequest,
    SingleAnalysisRequest,
)
from app.services.analysis_service import (
    delete_user_analysis,
    export_analysis_as_csv,
    get_user_analysis_by_id,
    list_user_analyses,
    run_and_save_long_analysis,
    run_and_save_multiple_analysis,
    run_and_save_single_analysis,
)

router = APIRouter(
    prefix="/api/v1/analyses",
    tags=["Sentiment Analysis"],
)

MAX_CSV_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/single", status_code=status.HTTP_201_CREATED)
def analyze_single(
    payload: SingleAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    return run_and_save_single_analysis(
        user=current_user,
        content=payload.content,
        title=payload.title,
        source=payload.source,
        include_in_brand_analytics=payload.include_in_brand_analytics,
        brand_name=payload.brand_name,
    )


@router.post("/long", status_code=status.HTTP_201_CREATED)
def analyze_long(
    payload: LongAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    return run_and_save_long_analysis(
        user=current_user,
        content=payload.content,
        title=payload.title,
        source=payload.source,
        include_in_brand_analytics=payload.include_in_brand_analytics,
        brand_name=payload.brand_name,
    )


@router.post("/multiple", status_code=status.HTTP_201_CREATED)
def analyze_multiple(
    payload: MultipleAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    return run_and_save_multiple_analysis(
        user=current_user,
        content=payload.content,
        comments=payload.comments,
        title=payload.title,
        source=payload.source,
        include_in_brand_analytics=payload.include_in_brand_analytics,
        brand_name=payload.brand_name,
    )


@router.post("/multiple/upload-csv", status_code=status.HTTP_201_CREATED)
async def analyze_multiple_csv_upload(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    include_in_brand_analytics: bool = Form(default=False),
    brand_name: str | None = Form(default=None),
    current_user: dict = Depends(get_current_user),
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

    if len(decoded) > 25000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV content exceeds the 25,000 character limit.",
        )

    return run_and_save_multiple_analysis(
        user=current_user,
        content=decoded,
        title=title or file.filename,
        source="CSV Upload",
        include_in_brand_analytics=include_in_brand_analytics,
        brand_name=brand_name,
    )


@router.get("")
def get_analyses(
    search: str | None = Query(default=None),
    sentiment: str | None = Query(default=None),
    type: str | None = Query(default=None),
    date: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    return list_user_analyses(
        user_id=current_user["_id"],
        search=search,
        sentiment=sentiment,
        analysis_type=type,
        date=date,
        skip=skip,
        limit=limit,
    )


@router.get("/{analysis_id}")
def get_analysis_detail(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_user_analysis_by_id(
        user_id=current_user["_id"],
        analysis_id=analysis_id,
    )


@router.get("/{analysis_id}/export")
def export_analysis(
    analysis_id: str,
    format: str = Query(default="csv", pattern="^(csv|json)$"),
    current_user: dict = Depends(get_current_user),
):
    analysis = get_user_analysis_by_id(
        user_id=current_user["_id"],
        analysis_id=analysis_id,
    )
    if format == "json":
        return analysis

    csv_body = export_analysis_as_csv(analysis)
    return Response(
        content=csv_body,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="tweetsense-{analysis_id}.csv"'
        },
    )


@router.delete("/{analysis_id}")
def remove_analysis(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
):
    return delete_user_analysis(
        user_id=current_user["_id"],
        analysis_id=analysis_id,
    )
