from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import Optional

from ..database import get_db
from .. import models
from ..auth import get_current_user, get_password_hash, verify_password

router = APIRouter(prefix="/api/profile", tags=["profile"])

class ProfileUpdate(BaseModel):
    name: str
    age: Optional[int] = None
    email: str

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

@router.get("/me")
def get_my_profile(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = current_user.role.value
    profile = None
    
    if role == "teacher":
        profile = db.query(models.Teacher).filter(models.Teacher.user_id == current_user.id).first()
    elif role == "student":
        profile = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    elif role == "admin":
        profile = db.query(models.Admin).filter(models.Admin.user_id == current_user.id).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return {
        "user_id": current_user.id,
        "email": current_user.email,
        "role": role,
        "name": profile.name,
        "age": getattr(profile, "age", None) # Admin might not have age mapped depending on schema
    }

@router.put("/me")
def update_my_profile(req: ProfileUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = current_user.role.value
    
    # Check if new email is taken by someone else
    if req.email != current_user.email:
        conflict = db.query(models.User).filter(models.User.email == req.email).first()
        if conflict:
            raise HTTPException(status_code=400, detail="Email is already in use by another account.")
        current_user.email = req.email
        
    profile = None
    if role == "teacher":
        profile = db.query(models.Teacher).filter(models.Teacher.user_id == current_user.id).first()
        profile.name = req.name
        if req.age is not None: profile.age = req.age
    elif role == "student":
        profile = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        profile.name = req.name
        if req.age is not None: profile.age = req.age
    elif role == "admin":
        profile = db.query(models.Admin).filter(models.Admin.user_id == current_user.id).first()
        profile.name = req.name
    
    db.commit()
    return {"message": "Profile updated successfully"}

@router.put("/password")
def update_password(req: PasswordUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(req.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
        
    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    return {"message": "Password updated successfully!"}
