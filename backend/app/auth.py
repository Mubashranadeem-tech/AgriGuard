from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.config import settings
from app.database import get_db
from app.schemas import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserProfileUpdate,
    UserPublic,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
token_router = APIRouter(tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token", auto_error=False)


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user_id: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": user_id,
        "role": role,
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def serialize_user(doc: dict) -> UserPublic:
    return UserPublic(
        id=str(doc["_id"]),
        full_name=doc["full_name"],
        email=doc["email"],
        role=doc.get("role", "farmer"),
        location=doc.get("location", ""),
        farm_name=doc.get("farm_name"),
        is_active=doc.get("is_active", True),
        created_at=doc["created_at"],
    )


def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Database = Depends(get_db),
) -> dict:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = payload.get("sub")
        if not user_id or not ObjectId.is_valid(user_id):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token.")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please log in again.")
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token.")

    user = db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account not found.")
    if not user.get("is_active", True):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")
    return user


def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges are required for this action.",
        )
    return current_user


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Database = Depends(get_db)) -> TokenResponse:
    email = payload.email.strip().lower()

    if db.users.find_one({"email": email}, {"_id": 1}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    now = datetime.now(timezone.utc)
    user_doc = {
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "farmer",
        "location": payload.location.strip(),
        "farm_name": payload.farm_name.strip() if payload.farm_name and payload.farm_name.strip() else None,
        "is_active": True,
        "created_at": now,
    }
    try:
        result = db.users.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user_doc["_id"] = result.inserted_id
    token = create_access_token(str(result.inserted_id), "farmer")
    return TokenResponse(access_token=token, user=serialize_user(user_doc))


def _authenticate_user(email: str, password: str, db: Database) -> TokenResponse:
    normalized = email.strip().lower()
    user = db.users.find_one({"email": normalized})
    if not user or not verify_password(password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support.",
        )

    token = create_access_token(str(user["_id"]), user.get("role", "farmer"))
    return TokenResponse(access_token=token, user=serialize_user(user))


@token_router.post("/token", response_model=TokenResponse)
def oauth2_login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Database = Depends(get_db),
) -> TokenResponse:
    return _authenticate_user(form_data.username, form_data.password, db)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Database = Depends(get_db)) -> TokenResponse:
    return _authenticate_user(payload.email, payload.password, db)


@router.post("/logout")
def logout(_: dict = Depends(get_current_user)) -> dict:
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserPublic)
def get_me(current_user: dict = Depends(get_current_user)) -> UserPublic:
    return serialize_user(current_user)


@router.put("/me", response_model=UserPublic)
def update_me(
    payload: UserProfileUpdate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> UserPublic:
    updates: dict = {}
    if payload.full_name is not None:
        updates["full_name"] = payload.full_name.strip()
    if payload.location is not None:
        updates["location"] = payload.location.strip()
    if payload.farm_name is not None:
        updates["farm_name"] = payload.farm_name.strip() or None

    if updates:
        db.users.update_one({"_id": current_user["_id"]}, {"$set": updates})
        current_user = db.users.find_one({"_id": current_user["_id"]}) or current_user
    return serialize_user(current_user)
