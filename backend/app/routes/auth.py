from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user
from app.schemas.auth import (
    ForgotPasswordSchema,
    LoginSchema,
    RegisterSchema,
    ResetPasswordSchema,
)
from app.services.auth_service import (
    authenticate_user,
    register_user,
    request_password_reset,
    reset_password_with_token,
)
from app.services.user_service import serialize_user_profile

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
    return serialize_user_profile(current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordSchema):
    return request_password_reset(payload)


@router.post("/reset-password")
def reset_password(payload: ResetPasswordSchema):
    return reset_password_with_token(payload)
