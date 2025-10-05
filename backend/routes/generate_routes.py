from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List, Optional
import os
import json
import logging

from db.session import get_db
from db.models import Prompt

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/generate", tags=["Generate"])

class CVAnalysisPayload(BaseModel):
    text: Optional[str] = None
    suggested_roles: Optional[List[str]] = []
    skills: Optional[List[str]] = []
    experience_years: Optional[int] = None

class GenerateRequest(BaseModel):
    role: str
    promptId: int
    difficulty: str = "Medium"
    count: int = 5
    cv_analysis: Optional[CVAnalysisPayload] = None

class Question(BaseModel):
    id: int
    text: str
    category: str

class GenerateResponse(BaseModel):
    questions: List[Question]
    source: str


def _summarize_cv(cv: Optional[CVAnalysisPayload]) -> str:
    if not cv:
        return ""
    parts = []
    if cv.experience_years:
        parts.append(f"Experience: {cv.experience_years} years.")
    if cv.skills:
        parts.append("Skills: " + ", ".join(cv.skills[:10]) + ".")
    if cv.text:
        snippet = (cv.text[:300] + '...') if len(cv.text or '') > 300 else (cv.text or '')
        parts.append("Summary: " + snippet)
    return " ".join(parts)


def _render_template(tmpl: str, variables: dict) -> str:
    out = tmpl
    for k, v in variables.items():
        out = out.replace(f"{{{{{k}}}}}", str(v))
    return out


def _stub_questions(role: str, skills: str, count: int) -> List[Question]:
    base = [
        ("General", f"Tell me about your experience relevant to {role}."),
        ("Motivation", f"Why are you interested in the {role} role?"),
        ("Experience", "Describe a challenging project and your impact."),
        ("Technical", f"Discuss a key concept or tool you listed: {skills or 'a core skill'}."),
        ("Behavioral", "How do you handle tight deadlines and conflicting priorities?")
    ]
    out: List[Question] = []
    for i in range(max(1, min(count, 10))):
        cat, text = base[i % len(base)]
        out.append(Question(id=i+1, text=text, category=cat))
    return out


@router.post("/questions", response_model=GenerateResponse)
async def generate_questions(payload: GenerateRequest, db: Session = Depends(get_db)):
    logger.info(f"🤖 Generating questions for role: {payload.role}, prompt ID: {payload.promptId}, difficulty: {payload.difficulty}")
    
    prompt = db.execute(select(Prompt).where(Prompt.id == payload.promptId)).scalars().first()
    if not prompt:
        logger.error(f"❌ Prompt not found: ID {payload.promptId}")
        raise HTTPException(status_code=404, detail="Prompt not found")

    cv_summary = _summarize_cv(payload.cv_analysis)
    skills = ", ".join((payload.cv_analysis.skills if payload.cv_analysis and payload.cv_analysis.skills else [])[:10])
    question_count = max(1, min(payload.count, 10))

    use_openai = os.getenv("USE_OPENAI", "false").lower() == "true"
    logger.info(f"🔧 OpenAI enabled: {use_openai}")
    
    if not use_openai:
        logger.info("📝 Using stub questions (OpenAI disabled)")
        return GenerateResponse(questions=_stub_questions(payload.role, skills, question_count), source="stub")

    # Build prompt for OpenAI
    system_msg = (
        "You are an expert interviewer. Generate high-quality, concise interview questions as JSON only. "
        "Include a mix of categories (General, Experience, Technical, Behavioral)."
    )
    variables = {
        "role": payload.role,
        "cv_summary": cv_summary,
        "skills": skills,
        "difficulty": payload.difficulty,
        "question_count": question_count,
    }
    rendered_template = _render_template(prompt.template, variables)

    try:
        from openai import OpenAI
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            logger.warning("⚠️ OpenAI API key not found, falling back to stub questions")
            return GenerateResponse(questions=_stub_questions(payload.role, skills, question_count), source="fallback_no_api_key")
        
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        logger.info(f"🚀 Calling OpenAI API with model: {model}")
        client = OpenAI(api_key=api_key)

        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_msg},
                {"role": "user", "content": (
                    f"Role: {payload.role}\n"
                    f"Difficulty: {payload.difficulty}\n"
                    f"Count: {question_count}\n"
                    f"CV Summary: {cv_summary}\n"
                    f"Skills: {skills}\n\n"
                    f"Instructions: {rendered_template}\n\n"
                    "Return valid JSON with this shape: {\"questions\":[{\"id\":number,\"text\":string,\"category\":string}]}"
                )}
            ],
            temperature=0.2,
            max_tokens=800,
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content or "{}"
        data = json.loads(content)
        items = data.get("questions", [])
        out: List[Question] = []
        for idx, q in enumerate(items[:question_count]):
            out.append(Question(id=q.get("id", idx+1), text=q.get("text", ""), category=q.get("category", "General")))
        
        if not out:
            logger.warning("⚠️ OpenAI returned empty questions, falling back to stub")
            return GenerateResponse(questions=_stub_questions(payload.role, skills, question_count), source="fallback_empty")
        
        logger.info(f"✅ Generated {len(out)} questions from OpenAI")
        return GenerateResponse(questions=out, source="openai")
    except Exception as e:
        logger.error(f"❌ OpenAI API error: {str(e)}, falling back to stub questions")
        return GenerateResponse(questions=_stub_questions(payload.role, skills, question_count), source="fallback_error")
