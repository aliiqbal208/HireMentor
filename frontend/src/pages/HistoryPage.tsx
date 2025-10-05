import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, TrendingUp, Eye, Trash2, Download } from 'lucide-react';

interface InterviewHistory {
  id: string;
  date: Date;
  role: string;
  difficulty: string;
  score: number;
  pass: boolean;
  questionsAnswered: number;
  totalQuestions: number;
  duration: number; // in minutes
}

const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState<InterviewHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading interview history
    setTimeout(() => {
      const mockHistory: InterviewHistory[] = [
        {
          id: '1',
          date: new Date('2024-01-15'),
          role: 'Software Engineer',
          difficulty: 'Medium',
          score: 85,
          pass: true,
          questionsAnswered: 5,
          totalQuestions: 5,
          duration: 25
        },
        {
          id: '2',
          date: new Date('2024-01-12'),
          role: 'Product Manager',
          difficulty: 'Hard',
          score: 72,
          pass: false,
          questionsAnswered: 4,
          totalQuestions: 5,
          duration: 30
        },
        {
          id: '3',
          date: new Date('2024-01-10'),
          role: 'Software Engineer',
          difficulty: 'Easy',
          score: 92,
          pass: true,
          questionsAnswered: 5,
          totalQuestions: 5,
          duration: 20
        }
      ];
      setInterviews(mockHistory);
      setIsLoading(false);
    }, 1000);
  }, []);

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

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const viewInterview = (interviewId: string) => {
    // Navigate to detailed view of specific interview
    console.log('Viewing interview:', interviewId);
  };

  const deleteInterview = (interviewId: string) => {
    setInterviews(interviews.filter(interview => interview.id !== interviewId));
  };

  const downloadReport = (interviewId: string) => {
    // Implement download functionality
    console.log('Downloading report for interview:', interviewId);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading History</h2>
          <p className="text-gray-600">Please wait while we fetch your interview history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Interview History</h1>
            <p className="text-gray-600 mt-2">Track your progress and review past interviews</p>
          </div>
          <button
            onClick={() => navigate('/interview')}
            className="btn-primary"
          >
            Start New Interview
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Interviews</p>
                <p className="text-2xl font-bold text-gray-900">{interviews.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pass Rate</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round((interviews.filter(i => i.pass).length / interviews.length) * 100) || 0}%
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(interviews.reduce((acc, i) => acc + i.score, 0) / interviews.length) || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Duration</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(interviews.reduce((acc, i) => acc + i.duration, 0) / interviews.length) || 0}m
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interview List */}
        {interviews.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Interviews Yet</h3>
            <p className="text-gray-600 mb-6">Start your first interview to see your history here.</p>
            <button
              onClick={() => navigate('/interview')}
              className="btn-primary"
            >
              Start Your First Interview
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Recent Interviews</h3>
            </div>
            <div className="divide-y divide-gray-200">
              {interviews.map((interview) => (
                <div key={interview.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h4 className="text-lg font-semibold text-gray-900">
                          {interview.role} Interview
                        </h4>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          interview.pass 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {interview.pass ? 'PASSED' : 'NEEDS WORK'}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {interview.difficulty}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          {formatDate(interview.date)} at {formatTime(interview.date)}
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {interview.duration} minutes
                        </div>
                        <div className="flex items-center">
                          <TrendingUp className="w-4 h-4 mr-1" />
                          {interview.questionsAnswered}/{interview.totalQuestions} questions
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      {/* Score Display */}
                      <div className={`w-16 h-16 rounded-full ${getScoreBgColor(interview.score)} flex items-center justify-center`}>
                        <span className={`text-lg font-bold ${getScoreColor(interview.score)}`}>
                          {interview.score}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex space-x-2">
                        <button
                          onClick={() => viewInterview(interview.id)}
                          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => downloadReport(interview.id)}
                          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                          title="Download Report"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => deleteInterview(interview.id)}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete Interview"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
