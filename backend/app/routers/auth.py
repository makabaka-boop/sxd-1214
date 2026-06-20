from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    verify_password,
    get_current_user,
    get_password_hash,
    require_role,
)
from app.core.config import settings
from app import schemas

router = APIRouter()


@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    with get_db() as conn:
        user = conn.execute(
            "SELECT id, username, hashed_password, full_name, role, is_active FROM users WHERE username = ?",
            [form_data.username]
        ).fetchone()
    
    if not user or not verify_password(form_data.password, user[2]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user[5]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user[0]), "username": user[1], "role": user[4]},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user[0],
            "username": user[1],
            "full_name": user[3],
            "role": user[4]
        }
    }


@router.get("/me")
def read_users_me(current_user: dict = Depends(get_current_user)):
    return current_user
