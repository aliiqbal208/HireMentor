#!/bin/bash

# Activate virtual environment and start the backend
cd "$(dirname "$0")"
source venv/bin/activate
python -m uvicorn main:app --reload --port 8000 --host 0.0.0.0

