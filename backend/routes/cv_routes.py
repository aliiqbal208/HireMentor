"""
CV-related API routes
Handles CV upload, parsing, and analysis endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import logging
from cv_parser import process_cv_upload

logger = logging.getLogger(__name__)


# Pydantic models
class CVUploadResponse(BaseModel):
    text: str
    suggested_roles: List[str]
    skills: List[str]
    experience_years: Optional[int]


# Create router
router = APIRouter(prefix="/cv", tags=["CV"])


@router.post("/upload", response_model=CVUploadResponse)
async def upload_cv(file: UploadFile = File(...)):
    """
    Upload and parse CV file to extract text and suggest roles
    
    - **file**: CV file (PDF, DOCX, or TXT)
    
    Returns:
    - **text**: Extracted text from CV
    - **suggested_roles**: List of suggested roles based on CV content
    - **skills**: List of skills found in CV
    - **experience_years**: Years of experience if detected
    """
    logger.info(f"📄 CV upload request: {file.filename} ({file.content_type}, {file.size} bytes)")
    
    try:
        # Validate file type
        allowed_extensions = ['pdf', 'docx', 'doc', 'txt']
        file_extension = file.filename.split('.')[-1].lower()
        
        if file_extension not in allowed_extensions:
            logger.error(f"❌ Unsupported file type: {file_extension}")
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file type '{file_extension}'. Allowed types: {', '.join(allowed_extensions)}"
            )
        
        # Process the CV file
        logger.info(f"🔄 Processing CV file: {file.filename}")
        result = await process_cv_upload(file)
        
        logger.info(f"✅ CV processed successfully:")
        logger.info(f"   📝 Text length: {len(result['text'])} characters")
        logger.info(f"   🎯 Suggested roles: {result['suggested_roles']}")
        logger.info(f"   🛠️ Skills found: {len(result['skills'])} skills")
        logger.info(f"   📅 Experience: {result['experience_years']} years")
        
        return CVUploadResponse(
            text=result["text"],
            suggested_roles=result["suggested_roles"],
            skills=result["skills"],
            experience_years=result["experience_years"]
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ CV upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"CV upload failed: {str(e)}")


@router.get("/supported-formats")
async def get_supported_formats():
    """
    Get list of supported CV file formats
    
    Returns:
    - **formats**: List of supported file extensions
    - **max_size**: Maximum file size in MB
    """
    return {
        "formats": ["pdf", "docx", "doc", "txt"],
        "max_size_mb": 10,
        "description": "Supported CV file formats for upload and analysis"
    }


@router.post("/analyze-text")
async def analyze_cv_text(text: str):
    """
    Analyze CV text content without file upload
    
    - **text**: CV text content to analyze
    
    Returns:
    - **suggested_roles**: List of suggested roles based on text content
    - **skills**: List of skills found in text
    - **experience_years**: Years of experience if detected
    """
    try:
        from cv_parser import analyze_cv_content
        
        analysis = analyze_cv_content(text)
        
        return {
            "suggested_roles": analysis["suggested_roles"],
            "skills": analysis["skills"],
            "experience_years": analysis["experience_years"]
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Text analysis failed: {str(e)}")
