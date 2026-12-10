from datetime import datetime, timezone

from fastapi import HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.core.security import hash_password
from app.database.connection import get_database
from app.schemas.auth import RegisterSchema
from app.core.security import (
    verify_password,
    create_access_token,
)
from app.schemas.auth import LoginSchema


def create_user_indexes():
    """Create indexes to prevent duplicate email addresses and usernames."""
    users = get_database()["users"]

    users.create_index("email", unique=True)
    users.create_index("username", unique=True, sparse=True)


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
        "user": {
            "id": str(user["_id"]),
            "account_type": user["account_type"],
            "full_name": user["full_name"],
            "email": user["email"],
        },
    }