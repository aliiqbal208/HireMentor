from fastapi import FastAPI, File, UploadFile, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import whisper
import tempfile
import os
from typing import Optional, List
import json
from pydantic import BaseModel
from dotenv import load_dotenv
import time
import logging
from routes.cv_routes import router as cv_router
from routes.tts_routes import router as tts_router
from routes.prompt_routes import router as prompt_router
from routes.role_routes import router as role_router
from routes.generate_routes import router as generate_router
from db.session import Base, engine

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Interview Prep API",
    description="AI-powered interview preparation backend with local Whisper STT",
    version="1.0.0"
)

# CORS middleware for Electron frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all incoming API requests"""
    start_time = time.time()
    
    # Log the incoming request
    logger.info(f"🌐 {request.method} {request.url.path} - Client: {request.client.host if request.client else 'unknown'}")
    
    # Log query parameters if any
    if request.query_params:
        logger.info(f"📋 Query params: {dict(request.query_params)}")
    
    # Process the request
    response = await call_next(request)
    
    # Calculate processing time
    process_time = time.time() - start_time
    
    # Log the response
    logger.info(f"✅ {request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.3f}s")
    
    return response

# Include routers
app.include_router(cv_router)
app.include_router(tts_router)
app.include_router(prompt_router)
app.include_router(role_router)
app.include_router(generate_router)

# Auto-create tables (temporary until migrations are added)
Base.metadata.create_all(bind=engine)

# Global Whisper model (loaded once at startup)
whisper_model = None

class TranscriptionRequest(BaseModel):
    audio_data: Optional[str] = None  # Base64 encoded audio

class QuestionRequest(BaseModel):
    role: str
    difficulty: str
    current_question: Optional[str] = None
    user_answer: Optional[str] = None

class AnalysisRequest(BaseModel):
    questions_and_answers: list
    cv_text: str
    role: str

@app.on_event("startup")
async def load_whisper_model():
    """Load Whisper model on startup with enhanced caching info"""
    global whisper_model
    import os
    from pathlib import Path

    model_name = os.getenv("WHISPER_MODEL", "base")
    logger.info(f"🚀 Starting Interview Prep API...")
    logger.info(f"🎤 Loading Whisper model '{model_name}'...")
    print(f"Loading Whisper model '{model_name}'...")

    model_info = {
        "tiny": {"params": "39M", "size": "~39MB"},
        "base": {"params": "74M", "size": "~74MB"},
        "small": {"params": "244M", "size": "~244MB"},
        "medium": {"params": "769M", "size": "~769MB"},
        "large": {"params": "1550M", "size": "~1550MB"},
        "turbo": {"params": "809M", "size": "~809MB"}
    }

    if model_name in model_info:
        info = model_info[model_name]
        print(f"Model specifications: {info['params']} parameters, {info['size']} download size")

    cache_dir = Path.home() / ".cache" / "whisper"
    model_file = cache_dir / f"{model_name}.pt"

    if model_file.exists():
        cached_size = model_file.stat().st_size / (1024 * 1024)
        print(f"Found cached model: {model_file}")
        print(f"Cached model size: {cached_size:.2f} MB")
        print("Using cached model (will validate checksum)...")
    else:
        print(f"No cached model found. Will download to: {model_file}")
        print("This may take a few minutes on first run...")

    whisper_model = whisper.load_model(model_name)

    try:
        model_path = whisper._MODELS[model_name]
        if os.path.exists(model_path):
            model_size = os.path.getsize(model_path)
            model_size_mb = model_size / (1024 * 1024)
            logger.info(f"✅ Whisper model loaded successfully!")
            logger.info(f"📁 Model file size: {model_size_mb:.2f} MB")
            logger.info(f"📍 Model location: {model_path}")
            logger.info(f"💾 Cache directory: {cache_dir}")
            print(f"✅ Whisper model loaded successfully!")
            print(f"📁 Model file size: {model_size_mb:.2f} MB")
            print(f"📍 Model location: {model_path}")
            print(f"💾 Cache directory: {cache_dir}")
        else:
            logger.info("✅ Whisper model loaded successfully!")
            logger.info("Note: Could not determine actual model file size")
            print("✅ Whisper model loaded successfully!")
            print("Note: Could not determine actual model file size")
    except Exception as e:
        logger.info("✅ Whisper model loaded successfully!")
        logger.info(f"Note: Could not determine model size: {e}")
        print("✅ Whisper model loaded successfully!")
        print(f"Note: Could not determine model size: {e}")
    
    logger.info("=" * 50)
    logger.info("🎯 API is ready to accept requests!")
    print("=" * 50)


@app.get("/")
async def root():
    return {"message": "Interview Prep API is running!", "whisper_loaded": whisper_model is not None}

@app.get("/health")
async def health_check():
    return JSONResponse(content={"status": "ok"})

@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Transcribe audio file using local Whisper"""
    logger.info(f"🎤 Transcribing audio file: {file.filename} ({file.content_type})")
    
    if not whisper_model:
        logger.error("❌ Whisper model not loaded")
        raise HTTPException(status_code=500, detail="Whisper model not loaded")
    
    try:
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp_file:
            content = await file.read()
            tmp_file.write(content)
            tmp_file_path = tmp_file.name
        
        # Transcribe using Whisper with optimizations for speed
        result = whisper_model.transcribe(
            tmp_file_path,
            fp16=False,  # Use fp32 for better compatibility
            language="en",  # Specify language for faster processing
            task="transcribe",  # Explicitly set task
            verbose=False,  # Reduce logging overhead
            no_speech_threshold=0.6,  # Adjust sensitivity
            logprob_threshold=-1.0,  # Adjust confidence threshold
            compression_ratio_threshold=2.4,  # Adjust compression threshold
            condition_on_previous_text=False,  # Disable for faster processing
            temperature=0.0,  # Deterministic output
            best_of=1,  # Single pass for speed
            beam_size=1,  # Single beam for speed
            patience=1.0,  # Reduce patience for faster processing
            length_penalty=1.0,  # Default length penalty
            suppress_tokens="-1",  # Suppress common tokens
            initial_prompt=None,  # No initial prompt for speed
            prefix=None,  # No prefix for speed
            suppress_blank=True,  # Suppress blank outputs
            word_timestamps=False,  # Disable word timestamps for speed
        )
        
        # Clean up temporary file
        os.unlink(tmp_file_path)
        
        transcription_text = result["text"]
        logger.info(f"✅ Transcription completed: {len(transcription_text)} characters")
        logger.info(f"📝 Transcribed text preview: {transcription_text[:100]}...")
        
        return {
            "text": transcription_text,
            "language": result.get("language", "unknown"),
            "segments": result.get("segments", [])
        }
    
    except Exception as e:
        logger.error(f"❌ Transcription failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@app.post("/generate-questions")
async def generate_questions(request: QuestionRequest):
    # Placeholder for future GPT question generation
    mock_questions = [
        {"id": 1, "text": "Tell me about yourself.", "category": "General"},
        {"id": 2, "text": "What are your strengths?", "category": "General"},
        {"id": 3, "text": "Describe a challenging project.", "category": "Experience"}
    ]
    return {"questions": mock_questions}

@app.post("/analyze-answer")
async def analyze_answer(request: QuestionRequest):
    """Analyze user's answer and provide feedback"""
    # This will be implemented with OpenAI API
    return {
        "feedback": "Good answer! You provided specific examples.",
        "score": 8,
        "suggestions": ["Try to be more specific about metrics", "Include more technical details"]
    }

@app.post("/analyze-interview")
async def analyze_interview(request: AnalysisRequest):
    """Analyze complete interview and provide final assessment"""
    # This will be implemented with OpenAI API
    return {
        "overall_score": 85,
        "pass": True,
        "strengths": [
            "Clear communication",
            "Good technical knowledge",
            "Strong problem-solving approach"
        ],
        "weaknesses": [
            "Could provide more specific examples",
            "Need to improve on system design questions"
        ],
        "recommendations": [
            "Practice more system design questions",
            "Prepare specific metrics for your projects",
            "Work on behavioral question examples"
        ],
        "detailed_analysis": {
            "technical_knowledge": 8,
            "communication": 9,
            "problem_solving": 7,
            "cultural_fit": 8
        }
    }

if __name__ == "__main__":
    import uvicorn
import utils.transport
import utils.session
    uvicorn.run(app, host="0.0.0.0", port=8000)
