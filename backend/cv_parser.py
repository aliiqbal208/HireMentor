"""
CV Parsing and Analysis Module
Handles CV file upload, text extraction, and content analysis
"""

import os
import re
import tempfile
import hashlib
import json
from typing import List, Optional, Dict
from fastapi import HTTPException, UploadFile, File
import PyPDF2
import docx
from pathlib import Path

# Caching directory for CV analysis results
CACHE_DIR = Path("backend/data/cv-cache").resolve()
CACHE_DIR.mkdir(parents=True, exist_ok=True)


def extract_text_from_pdf(file_path: str, max_pages: int = 5) -> str:
    """Extract text from first N pages of PDF file for speed"""
    try:
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            text = ""
            page_count = min(len(pdf_reader.pages), max_pages)
            for i in range(page_count):
                page_text = pdf_reader.pages[i].extract_text() or ""
                text += page_text + "\n"
            return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")


def extract_text_from_docx(file_path: str, max_paragraphs: int = 200) -> str:
    """Extract text from DOCX file with a cap on paragraphs"""
    try:
        doc = docx.Document(file_path)
        text_chunks = []
        for idx, paragraph in enumerate(doc.paragraphs):
            if idx >= max_paragraphs:
                break
            text_chunks.append(paragraph.text)
        return "\n".join(text_chunks)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading DOCX: {str(e)}")


def extract_text_from_txt(file_path: str, max_chars: int = 20000) -> str:
    """Extract text from TXT file with a character cap"""
    try:
        with open(file_path, 'r', encoding='utf-8') as file:
            content = file.read()
            return content[:max_chars]
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading TXT: {str(e)}")


def extract_text_from_file(file_path: str, file_extension: str) -> str:
    """Extract text from file based on extension (with limits)"""
    if file_extension == 'pdf':
        return extract_text_from_pdf(file_path, max_pages=5)
    elif file_extension in ['docx', 'doc']:
        return extract_text_from_docx(file_path, max_paragraphs=200)
    elif file_extension == 'txt':
        return extract_text_from_txt(file_path, max_chars=20000)
    else:
        raise HTTPException(
            status_code=400, 
            detail="Unsupported file type. Please upload PDF, DOCX, or TXT files."
        )


def _trim_text(cv_text: str, max_chars: int = 20000) -> str:
    if len(cv_text) > max_chars:
        return cv_text[:max_chars]
    return cv_text


def _contains_phrase(text_lower: str, phrase: str) -> bool:
    """Return True if phrase appears as a whole word/phrase using word boundaries.
    Handles dots and plus/hashtag safely via escaping. Case-insensitive input expected.
    """
    # Escape regex special chars but keep spaces as \s+ to allow flexible spacing/hyphen
    escaped = re.escape(phrase.lower())
    # Replace escaped spaces with flexible separator (space, hyphen or underscore)
    escaped = escaped.replace(r"\ ", r"[\s\-_]+")
    pattern = rf"\b{escaped}\b"
    return re.search(pattern, text_lower) is not None


def analyze_cv_content(cv_text: str) -> Dict[str, any]:
    """Analyze CV content and extract roles, skills, and experience"""
    cv_text = _trim_text(cv_text, 20000)
    cv_text_lower = cv_text.lower()
    
    # Normalize common separators to spaces
    cv_text_lower = re.sub(r"[\/_]", " ", cv_text_lower)
    
    # Define role keywords and their variations
    role_keywords = {
        "Software Engineer": [
            "software engineer", "software developer", "developer", "programmer", 
            "software development", "coding", "programming"
        ],
        "Frontend Developer": [
            "frontend", "front-end", "react", "vue", "angular", "javascript", 
            "typescript", "html", "css", "ui developer"
        ],
        "Backend Developer": [
            "backend", "back-end", "api", "server", "database", "python", 
            "java", "node.js", "spring", "django"
        ],
        "Full Stack Developer": [
            "full stack", "full-stack", "fullstack", "mern", "mean", 
            "lamp", "end-to-end"
        ],
        "Data Scientist": [
            "data scientist", "data science", "machine learning", "ml", 
            "ai", "artificial intelligence", "statistics", "analytics"
        ],
        "Data Engineer": [
            "data engineer", "data pipeline", "etl", "data warehouse", 
            "big data", "hadoop", "spark"
        ],
        "DevOps Engineer": [
            "devops", "dev ops", "ci/cd", "docker", "kubernetes", 
            "aws", "azure", "gcp", "infrastructure"
        ],
        "Product Manager": [
            "product manager", "product management", "product owner", 
            "scrum master", "agile", "product strategy"
        ],
        "UI/UX Designer": [
            "ui designer", "ux designer", "ui/ux", "user interface", 
            "user experience", "design", "figma", "sketch"
        ],
        "Mobile Developer": [
            "mobile developer", "ios", "android", "react native", 
            "flutter", "swift", "kotlin"
        ],
        "QA Engineer": [
            "qa engineer", "quality assurance", "testing", 
            "test engineer", "automation", "selenium"
        ],
        "System Administrator": [
            "system admin", "sysadmin", "linux", "windows server", 
            "network", "security"
        ],
        "Cloud Engineer": [
            "cloud engineer", "cloud architect", "aws", "azure", 
            "gcp", "cloud computing"
        ],
        "Security Engineer": [
            "security engineer", "cybersecurity", "security analyst", 
            "penetration testing", "vulnerability"
        ],
        "Business Analyst": [
            "business analyst", "ba", "requirements", 
            "stakeholder", "process improvement"
        ],
        "Project Manager": [
            "project manager", "project management", "pmp", 
            "agile", "scrum", "delivery manager"
        ]
    }
    
    # Extract skills
    skill_keywords = [
        "python", "javascript", "java", "react", "vue", "angular", "node.js", 
        "django", "flask", "spring", "sql", "mongodb", "postgresql", "mysql", 
        "redis", "docker", "kubernetes", "aws", "azure", "gcp", "git", 
        "jenkins", "terraform", "ansible", "linux", "windows", "macos", 
        "html", "css", "typescript", "machine learning", "tensorflow", 
        "pytorch", "pandas", "numpy", "scikit-learn", "data analysis",
        "agile", "scrum", "kanban", "jira", "confluence", "figma", 
        "sketch", "adobe", "photoshop"
    ]
    
    # Find matching roles using word-boundary matching
    suggested_roles = []
    for role, keywords in role_keywords.items():
        for keyword in keywords:
            if _contains_phrase(cv_text_lower, keyword):
                if role not in suggested_roles:
                    suggested_roles.append(role)
                break
    
    # Find skills using word-boundary matching to avoid substrings (e.g., java vs javascript)
    found_skills = []
    # Sort skills by length desc to favor longer phrases first
    for skill in sorted(skill_keywords, key=lambda s: len(s), reverse=True):
        if _contains_phrase(cv_text_lower, skill):
            # Prevent adding 'Java' if 'JavaScript' already matched exclusively
            if skill == 'java' and any(s in found_skills for s in ['JavaScript']):
                continue
            found_skills.append(skill.title())
    
    # Extract experience years (simple regex)
    experience_patterns = [
        r'(\d+)\s*years?\s*of\s*experience',
        r'experience\s*:\s*(\d+)\s*years?',
        r'(\d+)\s*years?\s*in\s*',
        r'(\d+)\+?\s*years?'
    ]
    
    experience_years = None
    for pattern in experience_patterns:
        match = re.search(pattern, cv_text_lower)
        if match:
            try:
                years = int(match.group(1))
                if years > 0 and years < 50:  # Reasonable range
                    experience_years = years
                    break
            except ValueError:
                continue
    
    # If no specific roles found, suggest based on skills
    if not suggested_roles:
        if any(_contains_phrase(cv_text_lower, k) for k in ["python", "java", "javascript", "react", "vue"]):
            suggested_roles.append("Software Engineer")
        if any(_contains_phrase(cv_text_lower, k) for k in ["data", "machine learning", "analytics", "statistics"]):
            suggested_roles.append("Data Scientist")
        if any(_contains_phrase(cv_text_lower, k) for k in ["design", "ui", "ux", "figma", "sketch"]):
            suggested_roles.append("UI/UX Designer")
        if any(_contains_phrase(cv_text_lower, k) for k in ["product", "management", "strategy"]):
            suggested_roles.append("Product Manager")
    
    # Default roles if nothing found
    if not suggested_roles:
        suggested_roles = ["Software Engineer", "Product Manager", "Data Scientist"]
    
    return {
        "suggested_roles": suggested_roles[:5],  # Limit to top 5
        "skills": found_skills[:10],  # Limit to top 10
        "experience_years": experience_years
    }


def _cache_path_for_hash(content_hash: str) -> Path:
    return CACHE_DIR / f"{content_hash}.json"


async def process_cv_upload(file: UploadFile) -> Dict[str, any]:
    """Process uploaded CV file and return analysis results, with caching"""
    try:
        # Read content for hashing and temp write
        content = await file.read()
        content_hash = hashlib.sha256(content).hexdigest()

        # Serve from cache if available
        cache_path = _cache_path_for_hash(content_hash)
        if cache_path.exists():
            try:
                with open(cache_path, "r", encoding="utf-8") as f:
                    cached = json.load(f)
                cached["cached"] = True
                return cached
            except Exception:
                pass
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=f".{file.filename.split('.')[-1]}") as tmp_file:
            tmp_file.write(content)
            tmp_file_path = tmp_file.name
        
        # Extract text based on file type
        file_extension = file.filename.split('.')[-1].lower()
        cv_text = extract_text_from_file(tmp_file_path, file_extension)
        
        # Analyze CV content
        analysis = analyze_cv_content(cv_text)
        result = {
            "text": _trim_text(cv_text, 20000),
            "suggested_roles": analysis["suggested_roles"],
            "skills": analysis["skills"],
            "experience_years": analysis["experience_years"]
        }
        
        # Cache the result
        try:
            with open(cache_path, "w", encoding="utf-8") as f:
                json.dump(result, f)
        except Exception:
            pass
        
        # Clean up temporary file
        os.unlink(tmp_file_path)
        
        return result
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CV processing failed: {str(e)}")
