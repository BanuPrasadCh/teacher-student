from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from ..database import get_db
from .. import models
from ..auth import verify_password, create_access_token

router = APIRouter(
    prefix="/api/auth",
    tags=["auth"]
)

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == request.email).first()
    
    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    
    # Resolve the specific profile ID based on role
    role_id = None
    if user.role == models.UserRole.teacher and user.teacher_profile:
        role_id = user.teacher_profile.id
    elif user.role == models.UserRole.student and user.student_profile:
        role_id = user.student_profile.id
    elif user.role == models.UserRole.admin and user.admin_profile:
        role_id = user.admin_profile.id

    # Create the token payload
    token_data = {
        "sub": user.email,
        "user_id": user.id,
        "role": user.role.value,
        "role_id": role_id
    }
    
    access_token = create_access_token(data=token_data)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role.value,
        "role_id": role_id,
        "user_id": user.id
    }
