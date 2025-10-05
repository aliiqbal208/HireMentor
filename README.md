# 🎯 HireMentor — Your AI mentor for interviews

An AI-powered web application built with React, TypeScript, and FastAPI that helps you prepare for interviews using advanced speech recognition and AI analysis.

## ✨ Features

- **🎤 Voice Recognition**: Local Whisper integration for speech-to-text
- **🤖 AI-Powered Questions**: Personalized questions based on your CV and target role
- **📊 Real-time Analysis**: Instant feedback and scoring during interviews
- **📈 Progress Tracking**: Complete interview history and performance analytics
- **🔒 Privacy-First**: All processing happens locally on your machine
- **💻 Cross-Platform**: Works on Windows, macOS, and Linux

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Electron      │    │   Python        │    │   OpenAI        │
│   (Frontend)    │◄──►│   FastAPI       │◄──►│   APIs          │
│   React + TS    │    │   + Local       │    │   (GPT only)    │
│                 │    │   Whisper       │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌─────────────────┐
│   Electron App  │    │   Piper (TTS)   │
│   (Renderer UI) │    │   Whisper (STT) │
└─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8+
- PostgreSQL 13+ (running locally)
- FFmpeg (for audio processing)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd interview-prep-app
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install frontend dependencies
   cd frontend && npm install
   
   # Install backend dependencies
   cd ../backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Set up environment variables**
   ```bash
   # Copy the example environment file
   cp backend/env.example backend/.env
   
   # Edit backend/.env and set required variables
   # Database
   DATABASE_URL=postgresql://postgres:admin@localhost:5432/ai-interview-assistant

   # Whisper (STT)
   WHISPER_MODEL=base  # tiny | base | small | medium | large | turbo

   # Piper (TTS) - optional, required for spoken questions
   # PIPER_BIN and PIPER_MODEL paths vary per system
   PIPER_BIN=/usr/local/bin/piper
   PIPER_MODEL=/usr/local/share/piper/en_US-amy-medium.onnx
   PIPER_VOICE_ID=en_US-amy-medium

   # OpenAI (Question generation)
   USE_OPENAI=true
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-4o-mini

   # App
   DEBUG=true
   ```

4. **Create database and seed initial data**
   ```bash
   # Ensure PostgreSQL is running and the DB exists
   createdb ai-interview-assistant || true

   # Start backend temporarily to run seeds (in one terminal)
   cd backend && source venv/bin/activate && python -m uvicorn main:app --reload --port 8000

   # Seed roles and prompts (in another terminal)
   curl -X POST http://localhost:8000/roles/seed
   curl -X POST http://localhost:8000/prompts/seed
   ```

5. **Start the application (Web)**
   ```bash
   # From the root directory
   npm run dev
   ```

This starts the FastAPI backend (port 8000) and the React frontend (port 3002).

## 📁 Project Structure

```
interview-prep-app/
├── frontend/                 # React + TypeScript frontend
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Main application pages
│   │   ├── services/       # API service functions
│   │   ├── types/          # TypeScript type definitions
│   │   └── utils/          # Utility functions
│   ├── public/             # Static assets and Electron main process
│   └── package.json
├── backend/                 # Python FastAPI backend
│   ├── main.py             # FastAPI application
│   ├── requirements.txt    # Python dependencies
│   └── .env                # Environment variables
├── package.json            # Root package.json with scripts
└── README.md
```

## 🎯 Usage

1. **Upload Your CV**: Start by uploading your resume in PDF, DOC, or TXT format
2. **Configure Interview**: Select your target role and difficulty level
3. **Practice**: Answer questions using voice recording or text input
4. **Get Feedback**: Receive instant analysis and detailed scoring
5. **Track Progress**: Review your interview history and improvement over time

## 🔧 Development

### Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run dev:frontend` - Start only the React frontend
- `npm run dev:backend` - Start only the FastAPI backend
- `npm run build` - Build the frontend for production
- `npm run electron` - Run the Electron app
- `npm run electron:dev` - Run the full development environment

### API Endpoints

The FastAPI backend provides the following endpoints:

- `GET /` - Basic health
- `GET /health` - Detailed health status
- `POST /transcribe` - Transcribe audio using local Whisper
- `POST /tts/speak` - Text-to-Speech via Piper
- `GET /tts/voices` - List available voices
- `GET /roles/` – List roles; `POST /roles/` create; `PUT/DELETE /roles/{id}` manage; `POST /roles/seed` seed default roles
- `GET /prompts/` – List prompts (filter by `role_tag`, `is_published`); `POST /prompts/` create; `PUT/DELETE /prompts/{id}` manage; publish/unpublish; `POST /prompts/seed` seed defaults
- `POST /cv/upload` – Upload CV and get analysis (text, roles, skills, experience)
- `GET /cv/supported-formats` – Supported extensions
- `POST /cv/analyze-text` – Analyze raw text
- `POST /generate/questions` – Generate interview questions (uses OpenAI if enabled)

Visit `http://localhost:8000/docs` for interactive API documentation.

## 🛠️ Technologies Used

### Frontend
- **Electron** - Desktop app framework
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **React Router** - Navigation
- **Lucide React** - Icons

### Backend
- **FastAPI** - Python web framework
- **OpenAI Whisper** - Local speech recognition
- **OpenAI GPT** - AI question generation and analysis
- **Uvicorn** - ASGI server
- **Pydantic** - Data validation

### Storage
- **PostgreSQL** - Prompts, roles, metadata (via SQLAlchemy + psycopg)
- **File System** - Temporary audio files and Piper cache

## 🔒 Privacy & Security

- **Local Processing**: All speech recognition happens on your machine
- **No Cloud Storage**: Your data never leaves your computer
- **Secure API Keys**: OpenAI API key is stored securely in environment variables
- **Temporary Files**: Audio files are automatically deleted after processing

## 📊 Whisper Model Options

The app uses different Whisper models based on your needs:

| Model | Size | Speed | Accuracy | Use Case |
|-------|------|-------|----------|----------|
| tiny | 39M | ~10x | Good | Quick testing |
| base | 74M | ~7x | Better | **Recommended** |
| small | 244M | ~4x | Very Good | High accuracy |
| medium | 769M | ~2x | Excellent | Best quality |
| large | 1550M | 1x | Best | Maximum accuracy |
| turbo | ~809M | Fast | Good | Optimized for speed |

## 📜 Logging

The backend logs all API requests and key operations (Whisper load, CV processing, OpenAI calls).

- Request logs include method, path, status, client IP, and duration
- Endpoint-specific logs include summaries (e.g., transcription length, roles/skills found)

You can view logs in the backend terminal where `uvicorn` is running.

## 🧪 Troubleshooting

- Ensure PostgreSQL is running and `DATABASE_URL` is correct
- If Whisper is slow on first run, it may be downloading the model (cached afterwards)
- If `/generate/questions` falls back to stubs, check `USE_OPENAI`, `OPENAI_API_KEY`, and network access
- For Piper TTS, verify `PIPER_BIN` and `PIPER_MODEL` paths, and that the model file exists

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OpenAI Whisper](https://github.com/openai/whisper) for speech recognition
- [FastAPI](https://fastapi.tiangolo.com/) for the backend framework
- [Electron](https://www.electronjs.org/) for desktop app capabilities
- [React](https://reactjs.org/) for the frontend framework

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/your-repo/issues) page
2. Create a new issue with detailed information
3. Contact the maintainers

---

**Happy Interviewing! 🎉**
