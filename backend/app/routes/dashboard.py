"""FastAPI routes for dashboard overview analytics."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.dashboard_service import get_dashboard_overview

router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Dashboard"],
)


@router.get("/overview")
def dashboard_overview(
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    return get_dashboard_overview(current_user, search=search)
