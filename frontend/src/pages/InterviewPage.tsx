import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mic, MicOff, CheckCircle, SkipForward } from 'lucide-react';

interface Question {
  id: number;
  text: string;
  category: string;
}

interface Answer {
  questionId: number;
  text: string;
  timestamp: Date;
}

interface PromptItem {
  id: number;
  title: string;
  description?: string;
}

interface RoleItem {
  id: number;
  name: string;
}

const InterviewPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const cvFile = location.state?.cvFile;
  const cvAnalysis = location.state?.cvAnalysis;

  const [isRecording, setIsRecording] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [interviewConfig, setInterviewConfig] = useState({
    role: cvAnalysis?.suggested_roles?.[0] || '',
    difficulty: 'Medium',
    questionCount: 5
  });
  const [hasStarted, setHasStarted] = useState(false);

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<number | ''>('');
  const API_BASE = 'http://localhost:8000';

  useEffect(() => {
    if (!cvFile) {
      navigate('/');
    }
  }, [cvFile, navigate]);

  // Fetch roles on mount
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await fetch(`${API_BASE}/roles/`);
        if (!res.ok) return;
        const data: RoleItem[] = await res.json();
        setRoles(data);
        // Pick default role: CV suggested if present in list, else first from API
        const cvSuggested = cvAnalysis?.suggested_roles?.[0];
        if (cvSuggested && data.find(r => r.name === cvSuggested)) {
          setInterviewConfig(cfg => ({ ...cfg, role: cvSuggested }));
        } else if (data.length > 0 && !interviewConfig.role) {
          setInterviewConfig(cfg => ({ ...cfg, role: data[0].name }));
        }
      } catch {}
    };
    loadRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch prompts when role changes
  useEffect(() => {
    const fetchPrompts = async () => {
      try {
        if (!interviewConfig.role) { setPrompts([]); setSelectedPromptId(''); return; }
        const params = new URLSearchParams();
        params.append('role', interviewConfig.role);
        let res = await fetch(`${API_BASE}/prompts/?${params.toString()}`);
        if (!res.ok) return;
        let data = await res.json();
        // Fallback: if no prompts for this role, load all prompts
        if (!data || data.length === 0) {
          const resAll = await fetch(`${API_BASE}/prompts/`);
          if (resAll.ok) {
            data = await resAll.json();
          }
        }
        const mapped: PromptItem[] = (data || []).map((p: any) => ({ id: p.id, title: p.title, description: p.description }));
        setPrompts(mapped);
        setSelectedPromptId(mapped.length > 0 ? mapped[0].id : '');
      } catch {}
    };
    fetchPrompts();
  }, [interviewConfig.role]);

  const startInterview = async () => {
    try {
      setIsLoading(true);
      // Call backend to generate questions
      const res = await fetch(`${API_BASE}/generate/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: interviewConfig.role,
          promptId: selectedPromptId,
          difficulty: interviewConfig.difficulty,
          count: interviewConfig.questionCount,
          cv_analysis: cvAnalysis || null,
        }),
      });
      if (!res.ok) throw new Error('Failed to generate questions');
      const data = await res.json();
      const genQuestions: Question[] = (data.questions || []).map((q: any, idx: number) => ({
        id: q.id ?? idx + 1,
        text: q.text,
        category: q.category || 'General',
      }));
      if (genQuestions.length === 0) throw new Error('No questions generated');
      setQuestions(genQuestions);
      setCurrentQuestion(genQuestions[0]);
      setQuestionIndex(0);
      setHasStarted(true);
    } catch (error) {
      console.error('Failed to start interview:', error);
      alert('Could not generate questions. Please check your configuration.');
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : 'audio/webm';
      
      const recorder = new MediaRecorder(stream, { 
        mimeType,
        audioBitsPerSecond: 16000
      });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: mimeType });
        await transcribeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start(1000);
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
      setRecordingDuration(0);
      const timer = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      (recorder as any).timer = timer;
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      if ((mediaRecorder as any).timer) {
        clearInterval((mediaRecorder as any).timer);
      }
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    setTranscriptionProgress(0);
    const progressInterval = setInterval(() => {
      setTranscriptionProgress(prev => {
        if (prev >= 85) return prev;
        const remaining = 85 - prev;
        const increment = Math.min(Math.random() * 6 + 2, remaining * 0.3);
        return Math.min(prev + increment, 85);
      });
    }, 400);
    const timeoutId = setTimeout(() => { setTranscriptionProgress(85); }, 10000);

    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');

      const response = await fetch('http://localhost:8000/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Transcription failed');
      }

      const result = await response.json();
      setCurrentAnswer(result.text);
      setTranscriptionProgress(100);
    } catch (error) {
      console.error('Transcription error:', error);
      setCurrentAnswer('Sorry, transcription failed. Please try again or type your answer.');
    } finally {
      clearInterval(progressInterval);
      clearTimeout(timeoutId);
      setIsTranscribing(false);
      setTranscriptionProgress(0);
    }
  };

  const submitAnswer = () => {
    if (currentAnswer.trim()) {
      const newAnswer: Answer = {
        questionId: currentQuestion!.id,
        text: currentAnswer,
        timestamp: new Date()
      };
      setAnswers([...answers, newAnswer]);
      setCurrentAnswer('');
      nextQuestion();
    }
  };

  const nextQuestion = () => {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex(questionIndex + 1);
      setCurrentQuestion(questions[questionIndex + 1]);
    } else {
      navigate('/results', { state: { questions, answers } });
    }
  };

  const skipQuestion = () => {
    nextQuestion();
  };

  if (!cvFile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No CV Uploaded</h2>
          <p className="text-gray-600 mb-4">Please upload your CV first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Ready to Start?</h2>
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Interview Configuration</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              value={interviewConfig.role}
              onChange={(e) => setInterviewConfig({...interviewConfig, role: e.target.value})}
              className="input-field"
            >
              {roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
            {cvAnalysis?.suggested_roles && (
              <p className="text-xs text-gray-500 mt-1">
                Based on your CV analysis
              </p>
            )}
          </div>

          {/* Prompt selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Prompt
            </label>
            <select
              value={selectedPromptId}
              onChange={(e) => setSelectedPromptId(e.target.value ? Number(e.target.value) : '')}
              className="input-field"
            >
              <option value="">Select a saved prompt</option>
              {prompts.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Prompts are filtered by the selected role.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Difficulty
            </label>
            <select
              value={interviewConfig.difficulty}
              onChange={(e) => setInterviewConfig({...interviewConfig, difficulty: e.target.value})}
              className="input-field"
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              onClick={startInterview}
              disabled={isLoading || !interviewConfig.role || !selectedPromptId}
              className="btn-primary"
            >
              {isLoading ? 'Starting...' : 'Start Interview'}
            </button>
            {!selectedPromptId && (
              <p className="text-xs text-gray-500 mt-2">Select a prompt to enable starting.</p>
            )}
          </div>
        </div>
      </div>

      {/* Show answer section only after interview has started */}
      {hasStarted && (
        <>
          <div className="bg-white rounded-lg shadow-md p-8 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Answer</h3>
            <div className="flex items-center space-x-4 mb-4">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isTranscribing}
                className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  isRecording
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-primary-600 hover:bg-primary-700 text-white'
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-4 h-4 mr-2" />
                    Stop Recording
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4 mr-2" />
                    Start Recording
                  </>
                )}
              </button>
              <span className="text-sm text-gray-500">
                {isRecording 
                  ? `Recording... ${recordingDuration}s` 
                  : isTranscribing 
                    ? `Transcribing... ${Math.round(transcriptionProgress)}%` 
                    : 'Click to record your answer'
                }
              </span>
            </div>

            <div className="relative">
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder={isTranscribing ? "Transcribing your speech..." : "Type your answer here or use voice recording..."}
                disabled={isTranscribing}
                className="w-full h-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {isTranscribing && (
                <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 rounded-lg">
                  <div className="flex flex-col items-center space-y-3 p-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    <div className="text-sm text-gray-600">Transcribing your speech...</div>
                    <div className="w-48 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${transcriptionProgress}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500">{Math.round(transcriptionProgress)}% complete</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              onClick={skipQuestion}
              className="btn-secondary flex items-center"
            >
              <SkipForward className="w-4 h-4 mr-2" />
              Skip Question
            </button>
            <button
              onClick={submitAnswer}
              disabled={!currentAnswer.trim() || isTranscribing}
              className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Submit Answer
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default InterviewPage;
