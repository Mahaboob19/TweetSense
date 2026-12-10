from datetime import datetime, timedelta, timezone
import hashlib
import secrets

from fastapi import HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.database.connection import get_database
from app.schemas.auth import (
    ForgotPasswordSchema,
    LoginSchema,
    RegisterSchema,
    ResetPasswordSchema,
)
from app.services.user_service import DEFAULT_PREFERENCES, serialize_user_profile


def create_user_indexes():
    """Create indexes to prevent duplicate email addresses and usernames."""
    database = get_database()
    users = database["users"]

    users.create_index("email", unique=True)
    users.create_index("username", unique=True, sparse=True)

    resets = database["password_resets"]
    resets.create_index("token_hash", unique=True)
    resets.create_index("expires_at", expireAfterSeconds=0)


def register_user(user_data: RegisterSchema):
    database = get_database()
    users = database["users"]

    user = user_data.model_dump(exclude={"confirm_password"})

    # Normalize email and username for consistent duplicate checking.
    user["email"] = user["email"].lower()

    if user.get("username"):
        user["username"] = user["username"].lower()

    # Never store the original password.
    plain_password = user.pop("password")
    user["password_hash"] = hash_password(plain_password)
    user["preferences"] = dict(DEFAULT_PREFERENCES)

    user["created_at"] = datetime.now(timezone.utc)
    user["updated_at"] = user["created_at"]

    try:
        result = users.insert_one(user)

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email or username is already registered.",
        )

    return {
        "id": str(result.inserted_id),
        "account_type": user["account_type"],
        "message": "Registration successful.",
    }


def authenticate_user(login_data: LoginSchema):
    database = get_database()
    users = database["users"]

    if login_data.account_type == "personal":
        identifier = login_data.identifier.strip().lower()

        if "@" in identifier:
            query = {
                "account_type": "personal",
                "email": identifier,
            }
        else:
            query = {
                "account_type": "personal",
                "username": identifier,
            }

    else:
        query = {
            "account_type": "business",
            "email": str(login_data.email).lower(),
        }

    user = users.find_one(query)

    # Use a generic error so we don't reveal whether an account exists.
    if not user or not verify_password(
        login_data.password,
        user["password_hash"],
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password.",
        )

    access_token = create_access_token(
        user_id=str(user["_id"]),
        account_type=user["account_type"],
    )

    return {
        "message": "Login successful.",
        "access_token": access_token,
        "token_type": "bearer",
        "user": serialize_user_profile(user),
    }


def request_password_reset(payload: ForgotPasswordSchema):
    database = get_database()
    email = str(payload.email).lower()

    user = database["users"].find_one({
        "email": email,
        "account_type": payload.account_type,
    })

    if not user:
        return {
            "message": "If an account with that email exists, a password reset token has been generated.",
            "reset_token": None,
        }

    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)

    database["password_resets"].insert_one({
        "user_id": user["_id"],
        "token_hash": token_hash,
        "used": False,
        "created_at": now,
        "expires_at": now + timedelta(minutes=15),
    })

    return {
        "message": "Password reset token generated. Use it within 15 minutes to set a new password.",
        "reset_token": raw_token,
    }


def reset_password_with_token(payload: ResetPasswordSchema):
    database = get_database()
    token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)

    reset_doc = database["password_resets"].find_one({
        "token_hash": token_hash,
        "used": False,
    })

    if not reset_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    expires_at = reset_doc["expires_at"]
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has expired.",
        )

    database["users"].update_one(
        {"_id": reset_doc["user_id"]},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": now,
            }
        },
    )

    database["password_resets"].update_one(
        {"_id": reset_doc["_id"]},
        {"$set": {"used": True, "used_at": now}},
    )

    return {"message": "Password has been reset successfully. You can now log in."}
