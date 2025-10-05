from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from db.session import get_db
from db.models import Prompt, PromptVersion
from pydantic import BaseModel
from sqlalchemy import select
from datetime import datetime

router = APIRouter(prefix="/prompts", tags=["Prompts"])


class PromptCreate(BaseModel):
    title: str
    description: Optional[str] = None
    template: str
    role_tags: List[str] = []
    author: Optional[str] = None
    is_published: bool = False


class PromptUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    template: Optional[str] = None
    role_tags: Optional[List[str]] = None
    author: Optional[str] = None
    is_published: Optional[bool] = None


class PromptRead(BaseModel):
    id: int
    title: str
    description: Optional[str]
    template: str
    role_tags: List[str]
    author: Optional[str]
    is_published: bool
    version: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


@router.post("/seed")
async def seed_prompts(db: Session = Depends(get_db)):
    existing = db.execute(select(Prompt).limit(1)).scalars().first()
    if existing:
        return {"seeded": False, "message": "Prompts already exist"}

    defaults: List[PromptCreate] = [
        PromptCreate(
            title="General SWE Interview",
            description="Behavioral + general software engineering questions",
            template=(
                "You are an interviewer for the {{role}} role. Use the candidate's CV summary: {{cv_summary}} "
                "and skills: {{skills}}. Generate {{question_count}} concise interview questions at "
                "{{difficulty}} difficulty. Include a mix of behavioral and technical. Return JSON only."
            ),
            role_tags=["Software Engineer", "Backend Developer", "Frontend Developer"],
            author="system",
            is_published=True,
        ),
        PromptCreate(
            title="Data Scientist Focus",
            description="ML/Stats-heavy questions",
            template=(
                "Act as a senior interviewer for {{role}}. Based on CV: {{cv_summary}} and skills: {{skills}}, "
                "create {{question_count}} questions focusing on ML, statistics, and problem framing at {{difficulty}}. "
                "Return JSON only."
            ),
            role_tags=["Data Scientist", "ML Engineer"],
            author="system",
            is_published=True,
        ),
        PromptCreate(
            title="Product Manager Behavioral",
            description="Strategy and execution",
            template=(
                "Interview a candidate for {{role}}. Using CV: {{cv_summary}}, craft {{question_count}} behavioral "
                "questions that probe product sense, execution, and leadership at {{difficulty}}. Return JSON only."
            ),
            role_tags=["Product Manager"],
            author="system",
            is_published=True,
        ),
    ]

    created = []
    for d in defaults:
        prompt = Prompt(
            title=d.title,
            description=d.description,
            template=d.template,
            role_tags=d.role_tags,
            author=d.author,
            is_published=d.is_published,
            version=1,
        )
        db.add(prompt)
        db.flush()
        version = PromptVersion(
            prompt_id=prompt.id,
            title=prompt.title,
            description=prompt.description,
            template=prompt.template,
            role_tags=prompt.role_tags,
            author=prompt.author,
            version=prompt.version,
        )
        db.add(version)
        created.append(prompt)

    db.commit()
    return {"seeded": True, "count": len(created)}


@router.get("/", response_model=List[PromptRead])
async def list_prompts(
    db: Session = Depends(get_db),
    role: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    stmt = select(Prompt)
    if role:
        stmt = stmt.where(Prompt.role_tags.contains([role]))
    if q:
        like = f"%{q}%"
        stmt = stmt.where(Prompt.title.ilike(like))
    stmt = stmt.order_by(Prompt.updated_at.desc()).limit(limit).offset(offset)
    rows = db.execute(stmt).scalars().all()
    return rows


@router.post("/", response_model=PromptRead)
async def create_prompt(payload: PromptCreate, db: Session = Depends(get_db)):
    prompt = Prompt(
        title=payload.title,
        description=payload.description,
        template=payload.template,
        role_tags=payload.role_tags or [],
        author=payload.author,
        is_published=payload.is_published,
        version=1,
    )
    db.add(prompt)
    db.flush()

    version = PromptVersion(
        prompt_id=prompt.id,
        title=prompt.title,
        description=prompt.description,
        template=prompt.template,
        role_tags=prompt.role_tags,
        author=prompt.author,
        version=prompt.version,
    )
    db.add(version)
    db.commit()
    db.refresh(prompt)
    return prompt


@router.get("/{prompt_id}", response_model=PromptRead)
async def get_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return prompt


@router.put("/{prompt_id}", response_model=PromptRead)
async def update_prompt(prompt_id: int, payload: PromptUpdate, db: Session = Depends(get_db)):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    if payload.title is not None:
        prompt.title = payload.title
    if payload.description is not None:
        prompt.description = payload.description
    if payload.template is not None:
        prompt.template = payload.template
    if payload.role_tags is not None:
        prompt.role_tags = payload.role_tags
    if payload.author is not None:
        prompt.author = payload.author
    if payload.is_published is not None:
        prompt.is_published = payload.is_published

    prompt.version += 1

    version = PromptVersion(
        prompt_id=prompt.id,
        title=prompt.title,
        description=prompt.description,
        template=prompt.template,
        role_tags=prompt.role_tags,
        author=prompt.author,
        version=prompt.version,
    )
    db.add(version)
    db.commit()
    db.refresh(prompt)
    return prompt


@router.delete("/{prompt_id}")
async def delete_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    db.delete(prompt)
    db.commit()
    return {"deleted": True}


@router.post("/{prompt_id}/publish", response_model=PromptRead)
async def publish_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    prompt.is_published = True
    db.commit()
    db.refresh(prompt)
    return prompt


@router.post("/{prompt_id}/unpublish", response_model=PromptRead)
async def unpublish_prompt(prompt_id: int, db: Session = Depends(get_db)):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    prompt.is_published = False
    db.commit()
    db.refresh(prompt)
    return prompt
