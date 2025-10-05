"""
TTS routes using Piper (open-source, offline TTS)
Requires environment variables:
- PIPER_BIN: path to piper binary (e.g., /usr/local/bin/piper)
- PIPER_MODEL: default voice model path (.onnx), e.g., ~/.local/share/piper/en_US-amy-medium.onnx
- PIPER_MODELS_DIR: optional dir to scan for available models
"""

import hashlib
import os
import subprocess
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi import Body
from fastapi.responses import FileResponse, JSONResponse

router = APIRouter(prefix="/tts", tags=["TTS"])

PIPER_BIN = os.getenv("PIPER_BIN", "piper")
PIPER_MODEL = os.getenv("PIPER_MODEL", "")
PIPER_MODELS_DIR = os.getenv("PIPER_MODELS_DIR", "")

CACHE_DIR = Path("backend/data/tts-cache").resolve()
CACHE_DIR.mkdir(parents=True, exist_ok=True)


def _voice_model_path(voice_model: str | None) -> str:
    if voice_model:
        return voice_model
    if PIPER_MODEL:
        return PIPER_MODEL
    raise HTTPException(status_code=500, detail="No Piper model configured. Set PIPER_MODEL or pass voiceModel.")


def _hash_key(text: str, voice_model: str) -> str:
    h = hashlib.sha256()
    h.update(text.encode("utf-8"))
    h.update(voice_model.encode("utf-8"))
    return h.hexdigest()


@router.get("/voices")
async def list_voices():
    models = []
    if PIPER_MODELS_DIR and Path(PIPER_MODELS_DIR).exists():
        for p in Path(PIPER_MODELS_DIR).glob("**/*.onnx"):
            models.append({
                "name": p.stem,
                "path": str(p)
            })
    default = PIPER_MODEL if PIPER_MODEL else None
    return {"default_model": default, "models": models}


@router.post("/speak")
async def tts_speak(
    text: str = Body(..., embed=True),
    voiceModel: str | None = Body(None, embed=True),
    format: str | None = Body("wav", embed=True),
):
    if not text or not text.strip():
        raise HTTPException(status_code=400, detail="text is required")

    model_path = _voice_model_path(voiceModel)
    if not Path(model_path).exists():
        raise HTTPException(status_code=400, detail=f"Voice model not found: {model_path}")

    ext = "wav" if format not in {"wav"} else format
    cache_key = _hash_key(text.strip(), model_path)
    out_file = CACHE_DIR / f"{cache_key}.{ext}"

    if out_file.exists():
        return FileResponse(str(out_file), media_type="audio/wav", filename=out_file.name)

    try:
        # Piper usage: piper -m model.onnx -f output.wav -t "text"
        # Using stdin is often recommended, but -t is simpler for our case.
        cmd = [PIPER_BIN, "-m", model_path, "-f", str(out_file), "-t", text]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0 or not out_file.exists():
            raise HTTPException(status_code=500, detail=f"Piper failed: {result.stderr or result.stdout}")
        return FileResponse(str(out_file), media_type="audio/wav", filename=out_file.name)
    except FileNotFoundError:
        raise HTTPException(status_code=500, detail="Piper binary not found. Set PIPER_BIN to the piper executable.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS failed: {e}")
