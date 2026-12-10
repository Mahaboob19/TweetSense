from fastapi import APIRouter, status
from fastapi import Depends


from app.schemas.auth import RegisterSchema, LoginSchema
from app.services.auth_service import (register_user, authenticate_user)
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(user_data: RegisterSchema):
    return register_user(user_data)

@router.post("/login")
def login(login_data: LoginSchema):
    return authenticate_user(login_data)

@router.get("/me")
def get_logged_in_user(
    current_user: dict = Depends(get_current_user),
):
    return {
        "id": str(current_user["_id"]),
        "account_type": current_user["account_type"],
        "full_name": current_user["full_name"],
        "email": current_user["email"],
    }