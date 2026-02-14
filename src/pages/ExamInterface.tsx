// ============================================================
// ExamInterface - The main exam taking interface
// Features:
// - One question per screen with smooth transitions
// - Progress indicator (Question X of 10)
// - 10-minute countdown timer
// - Auto-submit on timeout
// - Real-time answer saving
// - Anti-cheat monitoring
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getQuestionsForExam,
  saveAnswer,
  submitExam,
  updateCurrentQuestion,
  getExamConfig,
} from '@/services/database';
import { useAntiCheat } from '@/hooks/useAntiCheat';
import type { ExamAttempt, Question, DisqualificationLog } from '@/types';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
  AlertTriangle,
  CheckCircle,
  Shield,
  Ban,
  Eye,
  X,
} from 'lucide-react';

interface ExamInterfaceProps {
  attempt: ExamAttempt;
  onComplete: (attempt: ExamAttempt) => void;
}

export function ExamInterface({ attempt: initialAttempt, onComplete }: ExamInterfaceProps) {
  const [attempt, setAttempt] = useState(initialAttempt);
  const [questions, setQuestions] = useState<Omit<Question, 'correctOptionIndex'>[]>([]);
  const [currentIndex, setCurrentIndex] = useState(initialAttempt.currentQuestionIndex);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [disqualificationInfo, setDisqualificationInfo] = useState<DisqualificationLog | null>(null);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');
  const [isAnimating, setIsAnimating] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasSubmittedRef = useRef(false);

  // Load questions
  useEffect(() => {
    const loadedQuestions = getQuestionsForExam(attempt.questionOrder);
    setQuestions(loadedQuestions);
  }, [attempt.questionOrder]);

  // Calculate remaining time
  useEffect(() => {
    const config = getExamConfig();
    const startTime = new Date(attempt.startedAt).getTime();
    const endTime = startTime + config.durationMinutes * 60 * 1000;
    const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
    setTimeLeft(remaining);

    // If time already expired
    if (remaining <= 0 && !hasSubmittedRef.current) {
      hasSubmittedRef.current = true;
      const result = submitExam(attempt.id, 'timed_out');
      if (result.success && result.data) {
        onComplete(result.data);
      }
    }
  }, [attempt.startedAt, attempt.id, onComplete]);

  // Countdown timer
  useEffect(() => {
    if (isDisqualified) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Auto-submit on timeout
          if (!hasSubmittedRef.current) {
            hasSubmittedRef.current = true;
            const result = submitExam(attempt.id, 'timed_out');
            if (result.success && result.data) {
              onComplete(result.data);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [attempt.id, onComplete, isDisqualified]);

  // --------------------------------------------------------
  // Anti-Cheat: Disqualification handler
  // When a violation is detected, this callback is called
  // --------------------------------------------------------
  const handleDisqualification = useCallback(
    (log: DisqualificationLog) => {
      setIsDisqualified(true);
      setDisqualificationInfo(log);
      hasSubmittedRef.current = true;

      // Stop the timer
      if (timerRef.current) clearInterval(timerRef.current);

      // Auto-submit is handled by the disqualifyStudent service
      // We update the UI to show the disqualification message
      setTimeout(() => {
        const updatedAttempt = { ...attempt, status: 'disqualified' as const, disqualification: log };
        onComplete(updatedAttempt);
      }, 5000); // Show message for 5 seconds then redirect
    },
    [attempt, onComplete]
  );

  // Activate anti-cheat monitoring
  useAntiCheat({
    attemptId: attempt.id,
    isActive: !isDisqualified && !hasSubmittedRef.current,
    onDisqualification: handleDisqualification,
  });

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Handle answer selection
  const handleSelectAnswer = (optionIndex: number) => {
    if (isDisqualified) return;

    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return;

    // Save answer in real-time
    const result = saveAnswer(attempt.id, currentQuestion.id, optionIndex);
    if (result.success && result.data) {
      setAttempt(result.data);
    }
  };

  // Navigate between questions
  const goToQuestion = (index: number) => {
    if (index < 0 || index >= questions.length || isAnimating) return;
    setSlideDirection(index > currentIndex ? 'right' : 'left');
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex(index);
      updateCurrentQuestion(attempt.id, index);
      setIsAnimating(false);
    }, 150);
  };

  // Submit exam
  const handleSubmit = () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);

    const result = submitExam(attempt.id, 'completed');
    if (result.success && result.data) {
      onComplete(result.data);
    }
  };

  // Get current answer for a question
  const getSelectedAnswer = (questionId: string): number | null => {
    const answer = attempt.answers.find((a) => a.questionId === questionId);
    return answer?.selectedOptionIndex ?? null;
  };

  // If disqualified, show the disqualification screen
  if (isDisqualified) {
    return (
      <div className="fixed inset-0 bg-red-950/95 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 mx-auto rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center mb-6 animate-pulse">
            <Ban className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-red-700 dark:text-red-300 mb-2">
            DISQUALIFIED
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Your exam has been automatically submitted and marked as disqualified.
          </p>
          {disqualificationInfo && (
            <div className="bg-red-50 dark:bg-red-950/30 rounded-xl p-4 text-left text-sm text-red-700 dark:text-red-300 mb-4">
              <p><strong>Violation:</strong> {disqualificationInfo.reason.replace(/_/g, ' ')}</p>
              <p><strong>Details:</strong> {disqualificationInfo.description}</p>
            </div>
          )}
          <p className="text-xs text-gray-400">Redirecting in a few seconds...</p>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) return null;

  const selectedAnswer = getSelectedAnswer(currentQuestion.id);
  const answeredCount = attempt.answers.length;
  const isLowTime = timeLeft < 60;
  const isVeryLowTime = timeLeft < 30;

  return (
    <div className="fixed inset-0 bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm z-50 flex flex-col select-none">
      {/* Exam header bar */}
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-800/50 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 dark:text-white">ExamGuard</h1>
              <p className="text-[10px] text-gray-400">Proctored Exam</p>
            </div>
          </div>

          {/* Timer */}
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg transition-all ${isVeryLowTime
            ? 'bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 animate-pulse'
            : isLowTime
              ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
            }`}>
            <Clock className="w-5 h-5" />
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-800/50 px-4 py-2">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {answeredCount} answered
            </span>
          </div>
          <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className={`transition-all duration-150 ${isAnimating
            ? slideDirection === 'right'
              ? 'opacity-0 translate-x-8'
              : 'opacity-0 -translate-x-8'
            : 'opacity-100 translate-x-0'
            }`}>
            {/* Question number badge */}
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-sm font-bold">
                Q{currentIndex + 1}
              </span>
              <span className="text-xs text-gray-400">2 marks</span>
            </div>

            {/* Question text */}
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-8 leading-relaxed">
              {currentQuestion.text}
            </h2>

            {/* Question Image if available */}
            {currentQuestion.imageUrl && (
              <div
                className="mb-8 rounded-2xl overflow-hidden border-2 border-indigo-100/50 dark:border-indigo-900/50 shadow-xl shadow-indigo-500/5 cursor-zoom-in group/img"
                onClick={() => setZoomedImage(currentQuestion.imageUrl || null)}
              >
                <div className="relative">
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Question Diagram"
                    className="w-full max-h-96 object-contain bg-white dark:bg-gray-900 p-2 transition-transform duration-500 group-hover/img:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/5 transition-colors flex items-center justify-center">
                    <div className="bg-white/90 dark:bg-gray-900/90 p-2 rounded-full shadow-lg opacity-0 group-hover/img:opacity-100 transition-opacity transform translate-y-4 group-hover/img:translate-y-0">
                      <Eye className="w-5 h-5 text-indigo-500" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((option, i) => {
                const isSelected = selectedAnswer === i;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelectAnswer(i)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 group ${isSelected
                      ? 'border-indigo-500 bg-white/80 dark:bg-indigo-950/30 shadow-lg shadow-indigo-500/10'
                      : 'border-gray-100/50 dark:border-gray-700/50 bg-white/60 dark:bg-gray-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md'
                      }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 transition-all ${isSelected
                        ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-700 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:border-indigo-200'
                        }`}>
                        {String.fromCharCode(65 + i)}
                      </div>
                      <span className={`text-base ${isSelected
                        ? 'text-indigo-700 dark:text-indigo-300 font-medium'
                        : 'text-gray-700 dark:text-gray-300'
                        }`}>
                        {option}
                      </span>
                      {isSelected && (
                        <CheckCircle className="w-5 h-5 text-indigo-500 ml-auto shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Question navigator dots */}
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-t border-gray-200/50 dark:border-gray-800/50 px-4 py-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center gap-1.5 mb-3 flex-wrap">
            {questions.map((q, i) => {
              const isAnswered = attempt.answers.some((a) => a.questionId === q.id);
              const isCurrent = i === currentIndex;
              return (
                <button
                  key={q.id}
                  onClick={() => goToQuestion(i)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${isCurrent
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 scale-110'
                    : isAnswered
                      ? 'bg-emerald-50 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                      : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => goToQuestion(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium text-sm hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={() => setShowConfirmSubmit(true)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-medium text-sm shadow-lg shadow-emerald-500/25 transition-all"
              >
                <Send className="w-4 h-4" />
                Submit Exam
              </button>
            ) : (
              <button
                onClick={() => goToQuestion(currentIndex + 1)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-medium text-sm shadow-lg shadow-indigo-500/25 transition-all"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirm submit modal */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-gray-200 dark:border-gray-800">
            <div className="text-center mb-6">
              <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center mb-4">
                <AlertTriangle className="w-7 h-7 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Submit Exam?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                You have answered <strong>{answeredCount}</strong> out of <strong>{questions.length}</strong> questions.
                {answeredCount < questions.length && (
                  <span className="text-amber-600 dark:text-amber-400 block mt-1">
                    {questions.length - answeredCount} questions are unanswered!
                  </span>
                )}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmSubmit(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Go Back
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-medium text-sm shadow-lg shadow-emerald-500/25 transition-colors"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Image zoom modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex flex-col p-4 animate-fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div className="flex justify-end p-2">
            <button
              onClick={() => setZoomedImage(null)}
              className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden">
            <img
              src={zoomedImage}
              alt="Full size diagram"
              className="max-w-full max-h-full object-contain animate-zoom-in"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="text-center p-4">
            <p className="text-white/60 text-sm">Click anywhere to close</p>
          </div>
        </div>
      )}
    </div>
  );
}
