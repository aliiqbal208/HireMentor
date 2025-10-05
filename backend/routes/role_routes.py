from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from sqlalchemy import select
from db.session import get_db
from db.models import Role
from datetime import datetime

router = APIRouter(prefix="/roles", tags=["Roles"])


class RoleRead(BaseModel):
  id: int
  name: str
  description: str | None
  class Config:
    from_attributes = True

class RoleCreate(BaseModel):
  name: str
  description: str | None = None

class RoleUpdate(BaseModel):
  name: str | None = None
  description: str | None = None


@router.get("/", response_model=List[RoleRead])
async def list_roles(db: Session = Depends(get_db)):
  rows = db.execute(select(Role).order_by(Role.name.asc())).scalars().all()
  return rows


@router.post("/", response_model=RoleRead)
async def create_role(payload: RoleCreate, db: Session = Depends(get_db)):
  # Ensure unique name
  exists = db.execute(select(Role).where(Role.name == payload.name)).scalars().first()
  if exists:
    raise HTTPException(status_code=400, detail="Role with this name already exists")
  role = Role(name=payload.name, description=payload.description)
  db.add(role)
  db.commit()
  db.refresh(role)
  return role


@router.put("/{role_id}", response_model=RoleRead)
async def update_role(role_id: int, payload: RoleUpdate, db: Session = Depends(get_db)):
  role = db.get(Role, role_id)
  if not role:
    raise HTTPException(status_code=404, detail="Role not found")
  if payload.name is not None:
    # Check unique constraint for new name
    other = db.execute(select(Role).where(Role.name == payload.name, Role.id != role_id)).scalars().first()
    if other:
      raise HTTPException(status_code=400, detail="Another role with this name already exists")
    role.name = payload.name
  if payload.description is not None:
    role.description = payload.description
  db.commit()
  db.refresh(role)
  return role


@router.delete("/{role_id}")
async def delete_role(role_id: int, db: Session = Depends(get_db)):
  role = db.get(Role, role_id)
  if not role:
    raise HTTPException(status_code=404, detail="Role not found")
  db.delete(role)
  db.commit()
  return {"deleted": True}


@router.post("/seed")
async def seed_roles(db: Session = Depends(get_db)):
  existing = db.execute(select(Role).limit(1)).scalars().first()
  if existing:
    return {"seeded": False, "message": "Roles already exist"}

  names = [
    "Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer",
    "Data Scientist", "Data Engineer", "ML Engineer", "DevOps Engineer", "Cloud Engineer",
    "Product Manager", "Business Analyst", "UI/UX Designer", "Mobile Developer",
    "QA Engineer", "Security Engineer", "System Administrator", "Project Manager"
  ]
  for n in names:
    db.add(Role(name=n, description=None))
  db.commit()
  return {"seeded": True, "count": len(names)}
