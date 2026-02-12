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
      isVisible: true,
      isPublished: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    writeDB(DB_KEYS.EXAM_CONFIG, defaultConfig);
  }

  // Seed sample questions if none exist
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  if (questions.length === 0) {
    const sampleQuestions: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>[] = [
      { text: 'What is the main working principle of a transformer?', options: ['Electromagnetic induction', 'Electrostatic attraction', 'Photoelectric effect', 'Piezoelectric effect'], correctOptionIndex: 0, marks: 2 },
      { text: 'In a forward-biased PN junction diode, what primarily allows current flow?', options: ['Minority carrier drift', 'Majority carrier diffusion', 'Hole recombination only', 'Electron tunneling only'], correctOptionIndex: 1, marks: 2 },
      { text: 'What is the function of a capacitor in a DC power supply filter circuit?', options: ['Increase frequency', 'Reduce ripple voltage', 'Increase resistance', 'Store magnetic energy'], correctOptionIndex: 1, marks: 2 },
      { text: 'Which device is commonly used for voltage regulation in power supplies?', options: ['Rectifier diode', 'Zener diode', 'LED', 'Photodiode'], correctOptionIndex: 1, marks: 2 },
      { text: 'In a voltage divider circuit, what determines the output voltage?', options: ['Supply current only', 'Ratio of resistors', 'Type of wire used', 'Temperature of source'], correctOptionIndex: 1, marks: 2 },
      { text: 'Which component converts electrical energy into mechanical rotation?', options: ['Generator', 'Transformer', 'Electric motor', 'Relay'], correctOptionIndex: 2, marks: 2 },
      { text: 'A transistor operating in saturation region acts as:', options: ['Amplifier', 'Oscillator', 'Open switch', 'Closed switch'], correctOptionIndex: 3, marks: 2 },
      { text: 'What is the working principle of an inductor?', options: ['Opposes change in voltage', 'Stores energy in electric field', 'Stores energy in magnetic field', 'Converts DC to AC'], correctOptionIndex: 2, marks: 2 },
      { text: 'Which of the following components is used to isolate two circuits using magnetic coupling?', options: ['Capacitor', 'Transformer', 'BJT', 'SCR'], correctOptionIndex: 1, marks: 2 },
      { text: 'What is the primary function of a relay in control circuits?', options: ['Amplify voltage', 'Switch high-power circuits using low power', 'Convert AC to DC', 'Store electric charge'], correctOptionIndex: 1, marks: 2 },
    ];
    const now = new Date().toISOString();
    const seeded = sampleQuestions.map((q) => ({
      ...q,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    }));
    writeDB(DB_KEYS.QUESTIONS, seeded);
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
  correctOptionIndex: number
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
  correctOptionIndex: number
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
    isVisible: false,
    isPublished: false,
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
 * Start an exam attempt for a student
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

  // Check exam is published
  const config = getExamConfig();
  if (!config.isPublished) {
    return { success: false, error: 'Exam is not currently available' };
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
    if (existingAttempt.status === 'in_progress') {
      return { success: true, data: existingAttempt };
    }
    // If completed or disqualified, block
    return { success: false, error: 'You have already attempted this exam. Only one attempt is allowed.' };
  }

  // Get questions and randomize order
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  if (questions.length < config.totalQuestions) {
    return { success: false, error: 'Not enough questions available. Please contact admin.' };
  }

  // Shuffle and pick required number of questions
  const shuffled = [...questions].sort(() => Math.random() - 0.5);
  const selectedQuestions = shuffled.slice(0, config.totalQuestions);
  const questionOrder = selectedQuestions.map((q) => q.id);

  // Create the attempt
  const attempt: ExamAttempt = {
    id: uuidv4(),
    userId,
    username: user.username,
    examId: config.id,
    status: 'in_progress',
    answers: [],
    questionOrder,
    score: 0,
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

  if (attempt.status !== 'in_progress') {
    return { success: false, error: 'Exam is no longer in progress' };
  }

  // Get the question to check correctness
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  const question = questions.find((q) => q.id === questionId);

  if (!question) {
    return { success: false, error: 'Question not found' };
  }

  const isCorrect = selectedOptionIndex === question.correctOptionIndex;

  // Update or add the answer
  const existingIndex = attempt.answers.findIndex((a) => a.questionId === questionId);
  const answer: Answer = {
    questionId,
    selectedOptionIndex,
    isCorrect,
    answeredAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    attempt.answers[existingIndex] = answer;
  } else {
    attempt.answers.push(answer);
  }

  // Recalculate score
  attempt.score = attempt.answers.filter((a) => a.isCorrect).length * 2;

  writeDB(DB_KEYS.ATTEMPTS, attempts);
  return { success: true, data: attempt };
}

/** Update current question index */
export function updateCurrentQuestion(attemptId: string, index: number): void {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);
  if (attempt && attempt.status === 'in_progress') {
    attempt.currentQuestionIndex = index;
    writeDB(DB_KEYS.ATTEMPTS, attempts);
  }
}

/** Submit the exam */
export function submitExam(
  attemptId: string,
  status: AttemptStatus = 'completed'
): ApiResponse<ExamAttempt> {
  const attempts = readDB<ExamAttempt[]>(DB_KEYS.ATTEMPTS, []);
  const attempt = attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return { success: false, error: 'Attempt not found' };
  }

  if (attempt.status !== 'in_progress') {
    return { success: true, data: attempt }; // Already submitted
  }

  // Final score calculation
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  attempt.score = attempt.answers.reduce((total, ans) => {
    const q = questions.find((q) => q.id === ans.questionId);
    if (q && ans.selectedOptionIndex === q.correctOptionIndex) {
      return total + q.marks;
    }
    return total;
  }, 0);

  attempt.status = status;
  attempt.completedAt = new Date().toISOString();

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

  if (attempt.status !== 'in_progress') {
    return { success: true, data: attempt };
  }

  // Mark as disqualified
  attempt.status = 'disqualified';
  attempt.disqualification = log;
  attempt.completedAt = new Date().toISOString();

  // Calculate score up to this point (but it won't count)
  const questions = readDB<Question[]>(DB_KEYS.QUESTIONS, []);
  attempt.score = attempt.answers.reduce((total, ans) => {
    const q = questions.find((q) => q.id === ans.questionId);
    if (q && ans.selectedOptionIndex === q.correctOptionIndex) {
      return total + q.marks;
    }
    return total;
  }, 0);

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
