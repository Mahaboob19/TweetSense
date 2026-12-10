
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from bson import ObjectId

from app.core.security import decode_access_token
from app.database.connection import get_database


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
):
    # Check whether the Authorization header exists.
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)

        user_id = payload.get("sub")
        token_account_type = payload.get("account_type")

        if not user_id or not ObjectId.is_valid(user_id):
            raise InvalidTokenError("Invalid user ID.")

    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    database = get_database()

    user = database["users"].find_one({
        "_id": ObjectId(user_id)
    })

    if not user or user.get("account_type") != token_account_type:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User authentication is no longer valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


def get_current_business_user(
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("account_type") != "business":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Business account required to access this resource.",
        )
    return current_user
