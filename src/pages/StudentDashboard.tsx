// ============================================================
// StudentDashboard - Student's home page
// Shows exam details and start button, or results
// ============================================================

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  getExamConfig,
  getUserAttempt,
  startExam,
  startRound2Exam,
} from '@/services/database';
import type { ExamConfig, ExamAttempt } from '@/types';
import { ExamInterface } from './ExamInterface';
import { ExamInterfaceRound2 } from './ExamInterfaceRound2';
import {
  Clock,
  HelpCircle,
  Trophy,
  AlertTriangle,
  Play,
  CheckCircle,
  XCircle,
  BookOpen,
  Shield,
  Loader2,
  Lock,
  Ban,
  Zap,
  ArrowRight,
} from 'lucide-react';

export function StudentDashboard() {
  const { user, token } = useAuth();
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [isExamActive, setIsExamActive] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setExamConfig(getExamConfig());
    if (user) {
      const existingAttempt = getUserAttempt(user.id);
      setAttempt(existingAttempt);

      // Resume if exam is in progress
      if (existingAttempt) {
        if (existingAttempt.status === 'in_progress' && existingAttempt.currentRound === 1) {
          setIsExamActive(true);
        } else if (existingAttempt.round2Status === 'in_progress' && existingAttempt.currentRound === 2) {
          setIsExamActive(true);
        }
      }
    }
  }, [user]);

  const handleStartExam = async () => {
    if (!user || !token) return;
    setError('');
    setLoading(true);

    try {
      const result = await startExam(user.id, token);
      if (result.success && result.data) {
        setAttempt(result.data);
        setIsExamActive(true);
      } else {
        setError(result.error || 'Failed to start exam');
      }
    } catch {
      setError('Failed to start exam');
    } finally {
      setLoading(false);
    }
  };

  const handleStartRound2 = async () => {
    if (!user || !token) return;
    setError('');
    setLoading(true);

    try {
      const result = await startRound2Exam(user.id, token);
      if (result.success && result.data) {
        setAttempt(result.data);
        setIsExamActive(true);
      } else {
        setError(result.error || 'Failed to start Round 2');
      }
    } catch {
      setError('Failed to start Round 2');
    } finally {
      setLoading(false);
    }
  };

  const handleExamComplete = (completedAttempt: ExamAttempt) => {
    setAttempt(completedAttempt);
    setIsExamActive(false);
  };

  // If exam is active, show the appropriate exam interface
  if (isExamActive && attempt) {
    if (attempt.currentRound === 1) {
      return <ExamInterface attempt={attempt} onComplete={handleExamComplete} />;
    } else if (attempt.currentRound === 2) {
      return <ExamInterfaceRound2 attempt={attempt} onComplete={handleExamComplete} />;
    }
  }

  // If student has been disqualified (Global Disqualification)
  if (attempt?.status === 'disqualified' || attempt?.round2Status === 'disqualified') {
    return (
      <div className="min-h-screen px-6 py-6">
        <div className="max-w-lg mx-auto mt-12 animate-fade-in">
          <div className="bg-white/40 backdrop-blur-2xl border-2 border-red-100/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-red-900/50 p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
            <div className="w-20 h-20 mx-auto rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center mb-6">
              <Ban className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-red-700 dark:text-red-300 mb-2">Disqualified</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Your exam attempt has been disqualified due to a policy violation.
            </p>

            <div className="bg-red-50 dark:bg-red-950/30 rounded-xl p-4 text-left space-y-2 mb-6">
              <p className="text-sm text-red-700 dark:text-red-300">
                <strong>Reason:</strong> {attempt.disqualification?.reason.replace(/_/g, ' ')}
              </p>
              <p className="text-sm text-red-700 dark:text-red-300">
                <strong>Details:</strong> {attempt.disqualification?.description}
              </p>
              <p className="text-sm text-red-700 dark:text-red-300">
                <strong>Time:</strong> {attempt.disqualification ? new Date(attempt.disqualification.timestamp).toLocaleString() : ''}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/50 backdrop-blur-sm">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Score at time of disqualification: <strong className="text-gray-900 dark:text-white">{attempt.score}/{attempt.totalMarks}</strong>
              </p>
            </div>

            <p className="text-xs text-gray-400 mt-4">
              This attempt is locked. No further access is allowed. Contact your administrator for more information.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ROUND 1 COMPLETED OR ROUND 2 COMPLETED
  if (attempt?.status === 'completed' || attempt?.status === 'timed_out') {
    const round1Percentage = (attempt.round1Score / attempt.totalMarks) * 100;
    const isRound1Passed = attempt.round1Score > 6;

    // Check if Round 2 is also done
    const isRound2Done = attempt.round2Status === 'completed' || attempt.round2Status === 'timed_out';

    // Display Logic:
    // 1. If Round 2 is Done -> Show Final Results
    // 2. If Round 1 Passed & Round 2 Not Started -> Show "Start Round 2"
    // 3. If Round 1 Failed -> Show Failure Message

    if (isRound2Done) {
      // --- FINAL RESULTS (BOTH ROUNDS) ---
      return (
        <div className="min-h-screen px-6 py-6">
          <div className="max-w-2xl mx-auto mt-12 animate-fade-in">
            <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-8 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>

              <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mb-6">
                <Trophy className="w-10 h-10 text-emerald-500" />
              </div>

              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Assessment Completed!
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-8">
                You have successfully completed both rounds of the assessment.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Round 1 Score Card */}
                <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-6 border border-indigo-100 dark:border-indigo-800/50">
                  <h3 className="text-indigo-800 dark:text-indigo-300 font-bold mb-2">Round 1 Score</h3>
                  <p className="text-4xl font-bold text-indigo-600 dark:text-indigo-400">{attempt.round1Score}</p>
                  <p className="text-sm text-indigo-400 dark:text-indigo-500">out of {attempt.totalMarks}</p>
                </div>

                {/* Round 2 Score Card */}
                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-6 border border-amber-100 dark:border-amber-800/50">
                  <h3 className="text-amber-800 dark:text-amber-300 font-bold mb-2">Round 2 Score</h3>
                  <p className="text-4xl font-bold text-amber-600 dark:text-amber-400">{attempt.round2Score}</p>
                  <p className="text-sm text-amber-400 dark:text-amber-500">out of {attempt.totalMarks}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
                <p className="text-lg font-bold text-emerald-800 dark:text-emerald-300">
                  Total Score: {attempt.round1Score + attempt.round2Score} / {attempt.totalMarks * 2}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
                <Lock className="w-3.5 h-3.5" />
                Assessment is finalized. No further attempts allowed.
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isRound1Passed) {
      // --- ROUND 1 PASSED -> PROCEED TO ROUND 2 ---
      return (
        <div className="min-h-screen px-6 py-6">
          <div className="max-w-lg mx-auto mt-12 animate-fade-in">
            <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-8 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500"></div>

              <div className="w-20 h-20 mx-auto rounded-full bg-indigo-100 dark:bg-indigo-950/50 flex items-center justify-center mb-6">
                <CheckCircle className="w-10 h-10 text-indigo-500" />
              </div>

              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Round 1 passed!
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Great job! You scored <strong>{attempt.round1Score}</strong> out of {attempt.totalMarks}, which qualifies you for Round 2.
              </p>

              <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border border-amber-100 dark:border-amber-800/30 mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Round 2: Circuit Finding</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Identify circuits and components in this visual assessment.</p>

                {examConfig?.isRound2Visible ? (
                  <button
                    onClick={handleStartRound2}
                    disabled={loading || !examConfig?.isRound2Published}
                    className={`w-full py-3 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 group ${examConfig?.isRound2Published
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-amber-500/25 hover:shadow-amber-500/40'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed shadow-none'
                      }`}
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        {!examConfig?.isRound2Published && <Lock className="w-4 h-4" />}
                        {examConfig?.isRound2Published ? 'Start Round 2' : 'Round 2 Locked'}
                        <ArrowRight className={`w-4 h-4 ${examConfig?.isRound2Published ? 'group-hover:translate-x-1 transition-transform' : ''}`} />
                      </>
                    )}
                  </button>
                ) : (
                  <div className="text-center py-4 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-medium">
                    <Lock className="w-5 h-5 mx-auto mb-2" />
                    Round 2 is not currently available
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // --- ROUND 1 FAILED ---
    return (
      <div className="min-h-screen px-6 py-6">
        <div className="max-w-lg mx-auto mt-12 animate-fade-in">
          <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-amber-500"></div>
            <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center mb-6">
              <AlertTriangle className="w-10 h-10 text-amber-500" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Round 1 Not Passed
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              You scored <strong>{attempt.round1Score}</strong> out of {attempt.totalMarks}.<br />
              You need more than 6 marks to qualify for Round 2.
            </p>

            <div className="relative w-32 h-32 mx-auto mb-6">
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="6"
                  className="text-gray-200 dark:text-gray-700" />
                <circle cx="50" cy="50" r="45" fill="none" strokeWidth="6"
                  stroke="#f59e0b"
                  strokeDasharray={`${round1Percentage * 2.827} 282.7`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{attempt.round1Score}</span>
                <span className="text-xs text-gray-400">Score</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
              <Lock className="w-3.5 h-3.5" />
              Better luck next time!
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: Show exam details and start button
  return (
    <div className="max-w-2xl mx-auto mt-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Student Dashboard</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Welcome, {user?.username}!</p>
      </div>

      {examConfig?.isRound1Visible ? (
        <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 overflow-hidden animate-slide-in group hover:shadow-2xl transition-all duration-500">
          {/* Exam header */}
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <BookOpen className="w-6 h-6" />
              <h3 className="text-xl font-bold">{examConfig.title}</h3>
            </div>
            <p className="text-indigo-100 text-sm">{examConfig.description}</p>
          </div>

          {/* Exam specs */}
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/50 text-center backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                <HelpCircle className="w-5 h-5 mx-auto text-indigo-500 mb-1" />
                <p className="text-lg font-bold text-gray-900 dark:text-white">{examConfig.totalQuestions}</p>
                <p className="text-xs text-gray-500">Questions</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/50 text-center backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                <Trophy className="w-5 h-5 mx-auto text-amber-500 mb-1" />
                <p className="text-lg font-bold text-gray-900 dark:text-white">{examConfig.totalMarks}</p>
                <p className="text-xs text-gray-500">Total Marks</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/50 text-center backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                <Clock className="w-5 h-5 mx-auto text-emerald-500 mb-1" />
                <p className="text-lg font-bold text-gray-900 dark:text-white">{examConfig.durationMinutes}</p>
                <p className="text-xs text-gray-500">Minutes</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/50 text-center backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                <CheckCircle className="w-5 h-5 mx-auto text-purple-500 mb-1" />
                <p className="text-lg font-bold text-gray-900 dark:text-white">1</p>
                <p className="text-xs text-gray-500">Attempt</p>
              </div>
            </div>

            {/* Rules */}
            <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/50 rounded-xl p-4 backdrop-blur-sm">
              <h4 className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4" />
                Exam Rules &amp; Anti-Cheat Policy
              </h4>
              <ul className="space-y-1.5 text-sm text-amber-700 dark:text-amber-400">
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Do <strong>NOT</strong> switch tabs, minimize the browser, or navigate away</span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Do <strong>NOT</strong> refresh the page during the exam</span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Right-click, copy, and paste are disabled</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Any violation will result in <strong>immediate disqualification</strong></span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Exam will auto-submit when timer expires</span>
                </li>
              </ul>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800">
                <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {examConfig.isRound1Published ? (
              <button
                onClick={handleStartExam}
                disabled={loading}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold text-lg shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 disabled:opacity-50 transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                <div className="relative flex items-center gap-3">
                  {loading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      <Play className="w-6 h-6" />
                      Start Exam
                    </>
                  )}
                </div>
              </button>
            ) : (
              <div className="text-center py-4 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-medium">
                <Lock className="w-5 h-5 mx-auto mb-2" />
                Round 1 is not currently available
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-12 text-center animate-fade-in">
          <EyeOffIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4" />
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Exams Available</h3>
          <p className="text-gray-500 dark:text-gray-400">
            There are no exams available at this time. Please check back later.
          </p>
        </div>
      )}
    </div>
  );
}

// Simple eye-off icon inline component
function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}
