import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Mic, Brain, BarChart3, FileText, Play } from 'lucide-react';

interface CVAnalysis {
  text: string;
  suggested_roles: string[];
  skills: string[];
  experience_years?: number;
}

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvAnalysis, setCvAnalysis] = useState<CVAnalysis | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCvFile(file);
      await uploadAndAnalyzeCV(file);
    }
  };

  const uploadAndAnalyzeCV = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:8000/cv/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('CV upload failed');
      }

      const analysis = await response.json();
      setCvAnalysis(analysis);
    } catch (error) {
      console.error('CV analysis error:', error);
      alert('Failed to analyze CV. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleStartInterview = () => {
    if (cvFile && cvAnalysis) {
      navigate('/interview', { state: { cvFile, cvAnalysis } });
    } else {
      alert('Please upload your CV first');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            AI-Powered Interview Prep
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Upload your CV, practice with tailored questions, and get instant feedback 
            using advanced AI and speech recognition technology.
          </p>
        </div>

        {/* Main Action Card */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Get Started
            </h2>
            
            {/* CV Upload Section */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Your CV
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-gray-400 transition-colors">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label
                      htmlFor="cv-upload"
                      className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500"
                    >
                      <span>Upload a file</span>
                      <input
                        id="cv-upload"
                        name="cv-upload"
                        type="file"
                        className="sr-only"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={handleFileUpload}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PDF, DOC, DOCX, TXT up to 10MB</p>
                </div>
              </div>
              {isUploading && (
                <div className="mt-4 flex items-center justify-center p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-sm text-blue-800">Analyzing your CV...</span>
                </div>
              )}

              {cvFile && !isUploading && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800 mb-2">
                    ✓ {cvFile.name} uploaded successfully
                  </p>
                  {cvAnalysis && (
                    <div className="text-xs text-green-700">
                      <p><strong>Suggested Roles:</strong> {cvAnalysis.suggested_roles.join(', ')}</p>
                      {cvAnalysis.experience_years && (
                        <p><strong>Experience:</strong> {cvAnalysis.experience_years} years</p>
                      )}
                      <p><strong>Skills Found:</strong> {cvAnalysis.skills.slice(0, 5).join(', ')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Start Interview Button */}
            <div className="text-center">
              <button
                onClick={handleStartInterview}
                className="btn-primary text-lg px-8 py-3 inline-flex items-center"
              >
                <Play className="w-5 h-5 mr-2" />
                Start Interview
              </button>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Mic className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Voice Recognition
              </h3>
              <p className="text-gray-600">
                Practice speaking your answers with advanced speech-to-text technology
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Brain className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                AI-Powered Questions
              </h3>
              <p className="text-gray-600">
                Get personalized questions based on your CV and target role
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Instant Analysis
              </h3>
              <p className="text-gray-600">
                Receive detailed feedback and scoring after each interview
              </p>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              How It Works
            </h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">
                  1
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Upload CV</h3>
                <p className="text-sm text-gray-600">Upload your resume in any format</p>
              </div>
              <div className="text-center">
                <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">
                  2
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Configure</h3>
                <p className="text-sm text-gray-600">Select role and difficulty level</p>
              </div>
              <div className="text-center">
                <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">
                  3
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Practice</h3>
                <p className="text-sm text-gray-600">Answer questions using voice or text</p>
              </div>
              <div className="text-center">
                <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold">
                  4
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Analyze</h3>
                <p className="text-sm text-gray-600">Get detailed feedback and scores</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
