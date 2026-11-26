"""Authentication router for optional workspace accounts."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.auth import (
    create_access_token,
    get_current_user_optional,
    hash_password,
    verify_password,
)
from backend.database import get_db
from backend.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut
from database.models import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == payload.email.lower().strip()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    user = User(
        email=payload.email.lower().strip(),
        name=payload.name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        token=token,
        user=UserOut(id=user.id, email=user.email, name=user.name, role=user.role),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower().strip()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        token=token,
        user=UserOut(id=user.id, email=user.email, name=user.name, role=user.role),
    )


@router.get("/me")
def me(user: User | None = Depends(get_current_user_optional)):
    if not user:
        return {
            "authenticated": False,
            "workspace": "Personal Studio",
            "user": {"id": 0, "email": "studio@gardenforge.local", "name": "Landscape Designer", "role": "Personal Workspace"},
        }
    return {
        "authenticated": True,
        "workspace": "Personal Studio",
        "user": {"id": user.id, "email": user.email, "name": user.name, "role": user.role},
    }
