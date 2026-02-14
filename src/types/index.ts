// ============================================================
// ExamGuard - Type Definitions
// Complete type system for the MCQ examination platform
// ============================================================

/** User roles in the system */
export type UserRole = 'admin' | 'student';

/** Status of a disqualification */
export type DisqualificationReason =
  | 'tab_switch'
  | 'window_blur'
  | 'browser_minimize'
  | 'page_refresh'
  | 'navigation_away'
  | 'right_click'
  | 'copy_paste';

/** Status of an exam attempt */
export type AttemptStatus = 'in_progress' | 'completed' | 'disqualified' | 'timed_out';

/** User model - stored in the database */
export interface User {
  id: string;
  username: string;
  email: string;
  password: string; // In production, this would be hashed
  role: UserRole;
  ipAddress: string;
  createdAt: string;
}

/** MCQ Question model */
export interface Question {
  id: string;
  text: string;
  options: string[]; // Array of 4 options
  correctOptionIndex: number; // 0-3
  marks: number; // Always 2
  round: 1 | 2; // Round 1 or Round 2
  imageUrl?: string; // Optional image URL for the question
  createdAt: string;
  updatedAt: string;
}

/** Exam configuration */
export interface ExamConfig {
  id: string;
  title: string;
  description: string;
  totalQuestions: number; // 10
  totalMarks: number; // 20
  durationMinutes: number; // 10

  // Round 1 Permissions
  isRound1Visible: boolean;
  isRound1Published: boolean;

  // Round 2 Permissions
  isRound2Visible: boolean;
  isRound2Published: boolean;

  // Legacy flags (to be deprecated)
  isVisible?: boolean;
  isPublished?: boolean;

  createdAt: string;
  updatedAt: string;
}

/** Student's answer to a question */
export interface Answer {
  questionId: string;
  selectedOptionIndex: number | null; // null if unanswered
  isCorrect: boolean;
  answeredAt: string;
}

/** Disqualification log entry */
export interface DisqualificationLog {
  reason: DisqualificationReason;
  description: string;
  timestamp: string;
}

/** Exam attempt by a student */
export interface ExamAttempt {
  id: string;
  userId: string;
  username: string;
  examId: string;
  status: AttemptStatus;

  // Round 1 Data
  answers: Answer[];
  questionOrder: string[]; // Randomized question IDs for Round 1
  score: number;

  // Round 2 Data
  currentRound: 1 | 2;
  round1Score: number;
  round2Status: 'not_started' | 'in_progress' | 'completed' | 'disqualified' | 'timed_out';
  round2QuestionOrder: string[];
  round2Answers: Answer[];
  round2Score: number;

  totalMarks: number;
  startedAt: string;
  completedAt: string | null;
  ipAddress: string;
  disqualification: DisqualificationLog | null;
  currentQuestionIndex: number;
}

/** Auth context state */
export interface AuthState {
  user: Omit<User, 'password'> | null;
  token: string | null;
  isAuthenticated: boolean;
}

/** API Response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
