import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, TrendingUp, Clock, Star, Download } from 'lucide-react';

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

interface AnalysisResult {
  overallScore: number;
  pass: boolean;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  detailedAnalysis: {
    technicalKnowledge: number;
    communication: number;
    problemSolving: number;
    culturalFit: number;
  };
}

const ResultsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { questions, answers } = location.state || {};

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!questions || !answers) {
      navigate('/');
      return;
    }

    // Simulate analysis loading
    setTimeout(() => {
      const mockAnalysis: AnalysisResult = {
        overallScore: 85,
        pass: true,
        strengths: [
          "Clear and confident communication",
          "Strong technical knowledge demonstrated",
          "Good problem-solving approach",
          "Relevant experience highlighted well"
        ],
        weaknesses: [
          "Could provide more specific examples with metrics",
          "Need to improve on system design questions",
          "Should elaborate more on leadership experience"
        ],
        recommendations: [
          "Practice more system design questions",
          "Prepare specific metrics and numbers for your projects",
          "Work on behavioral question examples using STAR method",
          "Practice explaining technical concepts to non-technical audiences"
        ],
        detailedAnalysis: {
          technicalKnowledge: 8,
          communication: 9,
          problemSolving: 7,
          culturalFit: 8
        }
      };
      setAnalysis(mockAnalysis);
      setIsLoading(false);
    }, 2000);
  }, [questions, answers, navigate]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Analyzing Your Interview</h2>
          <p className="text-gray-600">Please wait while we process your responses...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No Results Available</h2>
          <p className="text-gray-600 mb-4">Something went wrong with the analysis.</p>
          <button
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Start Over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Interview Results</h1>
          <p className="text-gray-600">Here's how you performed in your practice interview</p>
        </div>

        {/* Overall Score Card */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Overall Performance</h2>
            <div className="flex items-center space-x-2">
              {analysis.pass ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <XCircle className="w-6 h-6 text-red-600" />
              )}
              <span className={`text-lg font-semibold ${analysis.pass ? 'text-green-600' : 'text-red-600'}`}>
                {analysis.pass ? 'PASS' : 'NEEDS IMPROVEMENT'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center justify-center mb-6">
            <div className={`w-32 h-32 rounded-full ${getScoreBgColor(analysis.overallScore)} flex items-center justify-center`}>
              <span className={`text-4xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                {analysis.overallScore}
              </span>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-lg text-gray-600 mb-2">Overall Score</p>
            <p className="text-sm text-gray-500">Out of 100 points</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Detailed Scores */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Detailed Breakdown</h3>
            <div className="space-y-4">
              {Object.entries(analysis.detailedAnalysis).map(([key, score]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${getScoreBgColor(score * 10)}`}
                        style={{ width: `${score * 10}%` }}
                      ></div>
                    </div>
                    <span className={`text-sm font-semibold ${getScoreColor(score * 10)}`}>
                      {score}/10
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interview Stats */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Interview Statistics</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Clock className="w-5 h-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Questions Answered</span>
                </div>
                <span className="font-semibold">{answers.length}/{questions.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Star className="w-5 h-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Average Answer Length</span>
                </div>
                <span className="font-semibold">
                  {Math.round(answers.reduce((acc, answer) => acc + answer.text.length, 0) / answers.length)} chars
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <TrendingUp className="w-5 h-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-600">Completion Rate</span>
                </div>
                <span className="font-semibold">
                  {Math.round((answers.length / questions.length) * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Strengths and Weaknesses */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Strengths */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold text-green-600 mb-4 flex items-center">
              <CheckCircle className="w-5 h-5 mr-2" />
              Strengths
            </h3>
            <ul className="space-y-2">
              {analysis.strengths.map((strength, index) => (
                <li key={index} className="flex items-start">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-gray-700">{strength}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Areas for Improvement */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold text-red-600 mb-4 flex items-center">
              <XCircle className="w-5 h-5 mr-2" />
              Areas for Improvement
            </h3>
            <ul className="space-y-2">
              {analysis.weaknesses.map((weakness, index) => (
                <li key={index} className="flex items-start">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-gray-700">{weakness}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Recommendations</h3>
          <ul className="space-y-3">
            {analysis.recommendations.map((recommendation, index) => (
              <li key={index} className="flex items-start">
                <div className="w-6 h-6 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-sm font-semibold mr-3 flex-shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <span className="text-gray-700">{recommendation}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => navigate('/interview')}
            className="btn-primary flex items-center"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            Practice Again
          </button>
          <button
            onClick={() => navigate('/history')}
            className="btn-secondary flex items-center"
          >
            <Clock className="w-4 h-4 mr-2" />
            View History
          </button>
          <button className="btn-secondary flex items-center">
            <Download className="w-4 h-4 mr-2" />
            Download Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
