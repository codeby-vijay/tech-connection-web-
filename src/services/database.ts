// ============================================================
// ExamGuard - Database Service (localStorage-based)
// Simulates a full database with CRUD operations
// In production, replace with MongoDB/PostgreSQL calls
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import type {
  User,
  Question,
  ExamConfig,
  ExamAttempt,
  Answer,
  AttemptStatus,
  DisqualificationLog,
  ApiResponse,
} from '@/types';

// Database keys in localStorage
const DB_KEYS = {
  USERS: 'examguard_users',
  QUESTIONS: 'examguard_questions',
  EXAM_CONFIG: 'examguard_exam_config',
  ATTEMPTS: 'examguard_attempts',
  IP_REGISTRY: 'examguard_ip_registry', // Maps IP -> userId
  TOKENS: 'examguard_tokens', // Maps token -> userId
} as const;

// ============================================================
// Helper: Read/Write from localStorage
// ============================================================
function readDB<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function writeDB<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ============================================================
// IP Address Detection
// Uses a public API to get the real IP, falls back to a mock
// ============================================================
let cachedIP: string | null = null;

export async function getClientIP(): Promise<string> {
  if (cachedIP) return cachedIP;
  try {
    const response = await fetch('https://api.ipify.org?format=json', {
      signal: AbortSignal.timeout(3000),
    });
    const data = await response.json();
    cachedIP = data.ip;
    return data.ip;
  } catch {
    // Fallback: generate a persistent pseudo-IP for this browser
    let storedIP = localStorage.getItem('examguard_device_ip');
    if (!storedIP) {
      storedIP = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
      localStorage.setItem('examguard_device_ip', storedIP);
    }
    cachedIP = storedIP;
    return storedIP;
  }
}

// ============================================================
// Initialize database with default data
// ============================================================
export function initializeDatabase(): void {
  // Create default admin if no users exist
  const users = readDB<User[]>(DB_KEYS.USERS, []);
  if (users.length === 0) {
    const adminUser: User = {
      id: uuidv4(),
      username: 'vijay',
      email: 'vijay@gmail.com',
      password: 'vijay23', // In production: bcrypt hash
      role: 'admin',
      ipAddress: 'system',
      createdAt: new Date().toISOString(),
    };
    console.log('Creating default admin user:', adminUser);
    writeDB(DB_KEYS.USERS, [adminUser]);
  } else {
    console.log('Database already initialized with users:', users.length);
  }

  // Create default exam config if none exists
  const config = readDB<ExamConfig | null>(DB_KEYS.EXAM_CONFIG, null);
  if (!config) {
    const defaultConfig: ExamConfig = {
      id: uuidv4(),
      title: 'Tech Connection - Electrical & Electronics Engineering Assessment',
      description: 'Test your technical knowledge with this comprehensive 10-question electrical and electronics engineering exam. You have 10 minutes to complete all questions.',
      totalQuestions: 10,
      totalMarks: 20,
      durationMinutes: 10,
      isRound1Visible: true,
      isRound1Published: false,
      isRound2Visible: true,
      isRound2Published: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    writeDB(DB_KEYS.EXAM_CONFIG, defaultConfig);
  }

  // Seed questions if empty OR if legacy Round 1 questions exist
  let questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);

  // Check if we still have the old placeholder Round 1 or Round 2 questions
  const hasLegacyQuestions = questions.some(q =>
    q.text.includes('Round 1 General Question') ||
    q.text.includes('Round 2 Technical Question')
  );

  if (questions.length === 0 || hasLegacyQuestions) {
    // If we have legacy questions, log it
    if (hasLegacyQuestions) {
      console.log('Detected legacy Round 1/2 questions. Resetting database...');
    }


    const newQuestions: Question[] = [
      {
        id: uuidv4(),
        text: 'Identify the circuit name from the given diagram.',
        options: [
          'Hartley Oscillator',
          'Phase Shift Oscillator',
          'Colpitts Oscillator',
          'Wien Bridge Oscillator',
        ],
        correctOptionIndex: 2, // Option C
        marks: 2,
        round: 2,
        imageUrl: '/assets/images/colpitts oscillator.png',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Round 1 Questions
      {
        id: uuidv4(),
        text: 'A linear time-invariant system has transfer function: H(s) = (s+2) / (s^2 - 4s + 13). The system is:',
        options: ['Stable and overdamped', 'Stable and underdamped', 'Unstable and oscillatory', 'Marginally stable'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'A circuit satisfies superposition but violates reciprocity. It must contain:',
        options: ['Only resistors', 'Only independent sources', 'Dependent source', 'Transformer'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'A system has poles at s = 0, s = -2, s = -3. The system is:',
        options: ['Stable', 'Unstable', 'Marginally stable', 'Oscillatory'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'In a non-minimum phase system, zeros lie in:',
        options: ['Left Half Plane', 'Right Half Plane', 'Imaginary axis only', 'Origin'],
        correctOptionIndex: 1, // B
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'A network contains only dependent sources. The Thevenin resistance is found by:',
        options: ['Short-circuit current method only', 'Open-circuit voltage method only', 'Applying a test source and finding V/I ratio', 'Deactivating dependent sources'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'In a BJT, Early effect results in:',
        options: ['Constant collector current', 'Base widening', 'Reduction in effective base width', 'Increase in emitter resistance'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'In a transmission line with characteristic impedance Z₀, if load impedance equals zero, reflection coefficient Γ is:',
        options: ['1', '–1', '0', '∞'],
        correctOptionIndex: 1, // B
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'In nodal analysis, if a voltage source is connected between two non-reference nodes, we must use:',
        options: ['KVL only', 'Superposition', 'Supernode concept', 'Mesh analysis'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'Consider a feedback system where open-loop gain A → ∞. Closed-loop gain becomes:',
        options: ['Infinite', 'Zero', '1/β', 'β'],
        correctOptionIndex: 2, // C
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uuidv4(),
        text: 'A diode reverse recovery time mainly affects circuits operating at:',
        options: ['Low frequency', 'High frequency', 'DC only', 'Zero bias'],
        correctOptionIndex: 1, // B
        marks: 2,
        round: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    writeDB(DB_KEYS.QUESTIONS, newQuestions);

    // Append checks for Round 2 legacy questions
    // This handles the case where Round 1 was fine but Round 2 still has junk
    const existingQs = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
    const hasLegacyRound2 = existingQs.some(q => q.text.includes('Round 2 Technical Question'));

    if (hasLegacyRound2) {
      console.log('Detected legacy Round 2 questions (post-seed check). Cleaning up...');
      const cleaned = existingQs.filter(q => !q.text.includes('Round 2 Technical Question'));
      writeDB(DB_KEYS.QUESTIONS, cleaned);
    }

    console.log('Database seeded/verified with default questions.');
  }
}

// ============================================================
// AUTH SERVICE
// ============================================================

/**
 * Register a new user
 * Enforces: one account per IP address for students
 */
export async function registerUser(
  username: string,
  email: string,
  password: string,
  role: 'student'
): Promise<ApiResponse<{ user: Omit<User, 'password'>; token: string }>> {
  const ip = await getClientIP();
  const users = readDB<User[]>(DB_KEYS.USERS, []);
  const ipRegistry = readDB<Record<string, string>>(DB_KEYS.IP_REGISTRY, {});

  // Check if username already exists
  if (users.find((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return { success: false, error: 'Username already taken' };
  }

  // Check if email already exists
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return { success: false, error: 'Email already registered' };
  }

  // IP-based registration enforcement for students
  if (role === 'student' && ipRegistry[ip]) {
    return {
      success: false,
      error: 'Only one account per device/IP is allowed for this exam',
    };
  }

  // Create the user
  const newUser: User = {
    id: uuidv4(),
    username,
    email,
    password, // In production: await bcrypt.hash(password, 12)
    role,
    ipAddress: ip,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeDB(DB_KEYS.USERS, users);

  // Register IP for students
  if (role === 'student') {
    ipRegistry[ip] = newUser.id;
    writeDB(DB_KEYS.IP_REGISTRY, ipRegistry);
  }

  // Generate token (simulated JWT)
  const token = `examguard_${uuidv4()}_${Date.now()}`;
  const tokens = readDB<Record<string, string>>(DB_KEYS.TOKENS, {});
  tokens[token] = newUser.id;
  writeDB(DB_KEYS.TOKENS, tokens);

  const { password: _, ...userWithoutPassword } = newUser;
  return { success: true, data: { user: userWithoutPassword, token } };
}

/**
 * Login an existing user
 */
export async function loginUser(
  username: string,
  password: string
): Promise<ApiResponse<{ user: Omit<User, 'password'>; token: string }>> {
  const users = readDB<User[]>(DB_KEYS.USERS, []);
  const user = users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
  );

  if (!user) {
    return { success: false, error: 'Invalid username or password' };
  }

  // Generate token
  const token = `examguard_${uuidv4()}_${Date.now()}`;
  const tokens = readDB<Record<string, string>>(DB_KEYS.TOKENS, {});
  tokens[token] = user.id;
  writeDB(DB_KEYS.TOKENS, tokens);

  const { password: _, ...userWithoutPassword } = user;
  return { success: true, data: { user: userWithoutPassword, token } };
}

/**
 * Validate a token and return the user
 */
export function validateToken(token: string): ApiResponse<Omit<User, 'password'>> {
  const tokens = readDB<Record<string, string>>(DB_KEYS.TOKENS, {});
  const userId = tokens[token];
  if (!userId) {
    return { success: false, error: 'Invalid or expired token' };
  }

  const users = readDB<User[]>(DB_KEYS.USERS, []);
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return { success: false, error: 'User not found' };
  }

  const { password: _, ...userWithoutPassword } = user;
  return { success: true, data: userWithoutPassword };
}

/**
 * Logout (invalidate token)
 */
export function logoutUser(token: string): void {
  const tokens = readDB<Record<string, string>>(DB_KEYS.TOKENS, {});
  delete tokens[token];
  writeDB(DB_KEYS.TOKENS, tokens);
}

// ============================================================
// QUESTION SERVICE
// ============================================================

/** Get all questions (admin only) */
export function getAllQuestions(): Question[] {
  return readDB<Question[]>(DB_KEYS.QUESTIONS, []);
}

/** Create a new question */
export function createQuestion(
  text: string,
  options: string[],
  correctOptionIndex: number,
  round: 1 | 2,
  imageUrl?: string
): ApiResponse<Question> {
  if (options.length !== 4) {
    return { success: false, error: 'Exactly 4 options are required' };
  }
  if (correctOptionIndex < 0 || correctOptionIndex > 3) {
    return { success: false, error: 'Correct option index must be 0-3' };
  }

  const now = new Date().toISOString();
  const question: Question = {
    id: uuidv4(),
    text,
    options,
    correctOptionIndex,
    marks: 2,
    round,
    imageUrl,
    createdAt: now,
    updatedAt: now,
  };

  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  questions.push(question);
  writeDB(DB_KEYS.QUESTIONS, questions);

  return { success: true, data: question };
}

/** Update a question */
export function updateQuestion(
  id: string,
  text: string,
  options: string[],
  correctOptionIndex: number,
  round: 1 | 2,
  imageUrl?: string
): ApiResponse<Question> {
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const index = questions.findIndex((q) => q.id === id);
  if (index === -1) {
    return { success: false, error: 'Question not found' };
  }

  questions[index] = {
    ...questions[index],
    text,
    options,
    correctOptionIndex,
    round,
    imageUrl,
    updatedAt: new Date().toISOString(),
  };
  writeDB(DB_KEYS.QUESTIONS, questions);

  return { success: true, data: questions[index] };
}

/** Delete a question */
export function deleteQuestion(id: string): ApiResponse<null> {
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const filtered = questions.filter((q) => q.id !== id);
  if (filtered.length === questions.length) {
    return { success: false, error: 'Question not found' };
  }
  writeDB(DB_KEYS.QUESTIONS, filtered);
  return { success: true, data: null };
}

// ============================================================
// EXAM CONFIG SERVICE
// ============================================================

/** Get exam configuration */
export function getExamConfig(): ExamConfig {
  return readDB<ExamConfig>(DB_KEYS.EXAM_CONFIG, {
    id: '',
    title: 'Exam',
    description: '',
    totalQuestions: 10,
    totalMarks: 20,
    durationMinutes: 10,
    isRound1Visible: false,
    isRound1Published: false,
    isRound2Visible: false,
    isRound2Published: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

/** Update exam configuration */
export function updateExamConfig(updates: Partial<ExamConfig>): ExamConfig {
  const config = getExamConfig();
  const updated = { ...config, ...updates, updatedAt: new Date().toISOString() };
  writeDB(DB_KEYS.EXAM_CONFIG, updated);
  return updated;
}

/** Reset exam - clears all attempts */
export function resetExam(): void {
  writeDB(DB_KEYS.ATTEMPTS, []);
}

// ============================================================
// EXAM ATTEMPT SERVICE
// ============================================================

/**
 * Start Round 1 exam attempt for a student
 * Validates: exam is published, IP matches, no previous attempt
 */
export async function startExam(
  userId: string,
  token: string
): Promise<ApiResponse<ExamAttempt>> {
  // Validate token
  const tokenResult = validateToken(token);
  if (!tokenResult.success || !tokenResult.data) {
    return { success: false, error: 'Unauthorized' };
  }

  if (tokenResult.data.role !== 'student') {
    return { success: false, error: 'Only students can take exams' };
  }

  // Check Round 1 is published
  const config = getExamConfig();
  if (!config.isRound1Published) {
    return { success: false, error: 'Round 1 is not currently available' };
  }

  // Check IP matches registered IP
  const ip = await getClientIP();
  const users = readDB<User[]>(DB_KEYS.USERS, []);
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return { success: false, error: 'User not found' };
  }

  if (user.ipAddress !== ip && user.ipAddress !== 'system') {
    return { success: false, error: 'IP address mismatch. Please use the same device you registered with.' };
  }

  // Check for existing attempt
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const existingAttempt = attempts.find((a) => a.userId === userId);

  if (existingAttempt) {
    // If attempt is in progress, return it (allow resume)
    if (existingAttempt.status === 'in_progress' || existingAttempt.round2Status === 'in_progress') {
      return { success: true, data: existingAttempt };
    }
    // If completed or disqualified
    return { success: false, error: 'You have already attempted the exam.' };
  }

  // Get Round 1 questions
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const round1Questions = questions.filter(q => q.round === 1);

  if (round1Questions.length < config.totalQuestions) {
    return { success: false, error: 'Not enough questions available. Please contact admin.' };
  }

  // Shuffle and pick required number of questions
  const shuffled = [...round1Questions].sort(() => Math.random() - 0.5);
  const selectedQuestions = shuffled.slice(0, config.totalQuestions);
  const questionOrder = selectedQuestions.map((q) => q.id);

  // Create the attempt
  const attempt: ExamAttempt = {
    id: uuidv4(),
    userId,
    username: user.username,
    examId: config.id,

    // Round 1
    status: 'in_progress',
    answers: [],
    questionOrder,
    score: 0,

    // Round 2 (Empty initially)
    currentRound: 1,
    round1Score: 0,
    round2Status: 'not_started',
    round2QuestionOrder: [],
    round2Answers: [],
    round2Score: 0,

    totalMarks: config.totalMarks,
    startedAt: new Date().toISOString(),
    completedAt: null,
    ipAddress: ip,
    disqualification: null,
    currentQuestionIndex: 0,
  };

  attempts.push(attempt);
  writeDB(DB_KEYS.ATTEMPTS, attempts);

  return { success: true, data: attempt };
}

/**
 * Start Round 2 for an existing attempt
 * Checks if student scored > 6 in Round 1
 */
export async function startRound2Exam(
  userId: string,
  token: string
): Promise<ApiResponse<ExamAttempt>> {
  // Validate token
  const tokenResult = validateToken(token);
  if (!tokenResult.success) {
    return { success: false, error: 'Unauthorized' };
  }

  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.userId === userId);

  if (!attempt) {
    return { success: false, error: 'No exam attempt found' };
  }

  // STRICT REQUIREMENT: Score > 6 to proceed
  if (attempt.score <= 6) {
    return { success: false, error: 'You are not eligible for Round 2. Must score more than 6 marks.' };
  }

  if (attempt.round2Status !== 'not_started') {
    return { success: true, data: attempt }; // Already started or done
  }

  // Get Round 2 questions
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const round2Questions = questions.filter(q => q.round === 2);
  // Check Round 2 is published
  const config = getExamConfig();
  if (!config.isRound2Published) {
    return { success: false, error: 'Round 2 is not currently available' };
  }

  // Shuffle and pick
  const shuffled = [...round2Questions].sort(() => Math.random() - 0.5);
  const selectedQuestions = shuffled.slice(0, config.totalQuestions); // Use same count or different if needed
  const questionOrder = selectedQuestions.map((q) => q.id);

  // Update attempt for Round 2
  attempt.currentRound = 2;
  attempt.round2Status = 'in_progress';
  attempt.round2QuestionOrder = questionOrder;
  attempt.currentQuestionIndex = 0; // Reset index for Round 2

  writeDB(DB_KEYS.ATTEMPTS, attempts);
  return { success: true, data: attempt };
}

/** Save an answer in real-time */
export function saveAnswer(
  attemptId: string,
  questionId: string,
  selectedOptionIndex: number | null
): ApiResponse<ExamAttempt> {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return { success: false, error: 'Attempt not found' };
  }

  // Check which round is active
  const isRound1Active = attempt.currentRound === 1 && attempt.status === 'in_progress';
  const isRound2Active = attempt.currentRound === 2 && attempt.round2Status === 'in_progress';

  if (!isRound1Active && !isRound2Active) {
    return { success: false, error: 'Exam/Round is no longer in progress' };
  }

  // Get the question
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const question = questions.find((q) => q.id === questionId);

  if (!question) {
    return { success: false, error: 'Question not found' };
  }

  const isCorrect = selectedOptionIndex === question.correctOptionIndex;

  const answer: Answer = {
    questionId,
    selectedOptionIndex,
    isCorrect,
    answeredAt: new Date().toISOString(),
  };

  if (attempt.currentRound === 1) {
    // Save to Round 1 answers
    const existingIndex = attempt.answers.findIndex((a) => a.questionId === questionId);
    if (existingIndex >= 0) {
      attempt.answers[existingIndex] = answer;
    } else {
      attempt.answers.push(answer);
    }
    // Update live score for Round 1
    attempt.score = attempt.answers.filter((a) => a.isCorrect).length * 2;
  } else {
    // Save to Round 2 answers
    const existingIndex = attempt.round2Answers.findIndex((a) => a.questionId === questionId);
    if (existingIndex >= 0) {
      attempt.round2Answers[existingIndex] = answer;
    } else {
      attempt.round2Answers.push(answer);
    }
    // Update live score for Round 2
    attempt.round2Score = attempt.round2Answers.filter((a) => a.isCorrect).length * 2;
  }

  writeDB(DB_KEYS.ATTEMPTS, attempts);
  return { success: true, data: attempt };
}

/** Update current question index */
export function updateCurrentQuestion(attemptId: string, index: number): void {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);
  if (attempt) {
    attempt.currentQuestionIndex = index;
    writeDB(DB_KEYS.ATTEMPTS, attempts);
  }
}

/** Submit the exam (Round 1 or Round 2) */
export function submitExam(
  attemptId: string,
  status: AttemptStatus = 'completed'
): ApiResponse<ExamAttempt> {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return { success: false, error: 'Attempt not found' };
  }

  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);

  if (attempt.currentRound === 1) {
    // Submit Round 1
    if (attempt.status !== 'in_progress') return { success: true, data: attempt };

    attempt.score = attempt.answers.reduce((total, ans) => {
      const q = questions.find((q) => q.id === ans.questionId);
      if (q && ans.selectedOptionIndex === q.correctOptionIndex) {
        return total + q.marks;
      }
      return total;
    }, 0);

    // Lock Round 1 score
    attempt.round1Score = attempt.score;
    attempt.status = status;

    // Check Round 2 Eligibility (Score > 6)
    if (attempt.score > 6) {
      // Just mark round 1 done, user needs to click "Start Round 2"
    } else {
      // Failed, no round 2
      attempt.completedAt = new Date().toISOString();
    }
  } else {
    // Submit Round 2
    if (attempt.round2Status !== 'in_progress') return { success: true, data: attempt };

    attempt.round2Score = attempt.round2Answers.reduce((total, ans) => {
      const q = questions.find((q) => q.id === ans.questionId);
      if (q && ans.selectedOptionIndex === q.correctOptionIndex) {
        return total + q.marks;
      }
      return total;
    }, 0);

    attempt.round2Status = status as any;
    attempt.completedAt = new Date().toISOString();
  }

  writeDB(DB_KEYS.ATTEMPTS, attempts);
  return { success: true, data: attempt };
}

/**
 * Disqualify a student
 * Called when anti-cheat detects a violation
 */
export function disqualifyStudent(
  attemptId: string,
  log: DisqualificationLog
): ApiResponse<ExamAttempt> {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return { success: false, error: 'Attempt not found' };
  }

  // Disqualify from CURRENT round context
  if (attempt.currentRound === 1) {
    attempt.status = 'disqualified';
  } else {
    attempt.round2Status = 'disqualified';
  }

  attempt.disqualification = log;
  attempt.completedAt = new Date().toISOString();

  writeDB(DB_KEYS.ATTEMPTS, attempts);
  return { success: true, data: attempt };
}

/** Get attempt for a specific user */
export function getUserAttempt(userId: string): ExamAttempt | null {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  return attempts.find((a) => a.userId === userId) || null;
}

/** Get all attempts (admin only) */
export function getAllAttempts(): ExamAttempt[] {
  return readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
}

/** Get all registered students */
export function getAllStudents(): Omit<User, 'password'>[] {
  const users = readDB<User[]>(DB_KEYS.USERS, []);
  return users
    .filter((u) => u.role === 'student')
    .map(({ password: _, ...rest }) => rest);
}

/** Get question by ID (without correct answer for students) */
export function getQuestionForStudent(id: string): Omit<Question, 'correctOptionIndex'> | null {
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const q = questions.find((q) => q.id === id);
  if (!q) return null;
  const { correctOptionIndex: _, ...safeQuestion } = q;
  return safeQuestion;
}

/** Get questions by IDs for exam (without correct answers) */
export function getQuestionsForExam(ids: string[]): Omit<Question, 'correctOptionIndex'>[] {
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  return ids
    .map((id) => questions.find((q) => q.id === id))
    .filter((q): q is Question => q !== undefined)
    .map(({ correctOptionIndex: _, ...rest }) => rest);
}
