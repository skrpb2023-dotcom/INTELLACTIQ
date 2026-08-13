export interface Subject {
  id: string;
  name: string;
  icon: string; // Lucide icon name
  description: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  description: string;
}

export interface MCQ {
  id: string;
  subjectId: string;
  chapterId: string;
  question: string; // In Bengali
  options: string[]; // 4 options in Bengali
  correctAnswerIndex: number; // 0, 1, 2, or 3
  explanation?: string; // Optional explanation in Bengali/English
}

export interface LAQ {
  id: string;
  subjectId: string;
  chapterId: string;
  question: string; // In Bengali
  keyPoints: string[]; // Key learning points in Bengali
  sampleAnswer: string; // Sample correct answer in Bengali
}

export interface DoubtItem {
  id: string;
  type: 'MCQ' | 'LAQ';
  subjectId: string;
  chapterId: string;
  question: string;
  options?: string[]; // for MCQ
  correctAnswerIndex?: number; // for MCQ
  keyPoints?: string[]; // for LAQ
  sampleAnswer?: string; // for LAQ
  savedAt: string; // Date string
  notes?: string; // User-written study notes for the doubt
}

export interface Settings {
  timerDuration: number; // in seconds, default is 8
  isTimerEnabled: boolean;
  isAdminMode: boolean;
}

export interface StudentSession {
  id: string; // sessionId
  name: string; // Student name
  passwordEncrypted?: string; // Encrypted student account password for authorized admin tracker view
  deviceId: string; // Device ID / IP Fingerprint (e.g. DEV-8A3F91-X9A)
  deviceInfo?: string; // e.g. "Chrome on Windows (1920x1080)"
  loginTime: string; // Formatted date string
  lastActiveTime: string; // ISO date string
  status: 'active' | 'offline' | 'logged_out';
  banned?: boolean;
}

export interface BannedStudent {
  id: string; // document id
  name: string; // student name
  deviceId: string; // device ID / IP fingerprint banned
  deviceInfo?: string;
  bannedAt: string; // ISO / formatted date string
  reason?: string;
}

export interface TestSeriesPaper {
  id: string;
  testName: string; // e.g. "Mock Test 1 - Physical Science"
  subjectId: string; // e.g. "phys", "math"
  totalMarks: number; // e.g. 50 or 90
  testPaperUrl: string; // PDF/Image data URL or file link
  testPaperFileName?: string;
  testPaperFileType?: 'pdf' | 'image';
  solutionPaperUrl?: string; // Solution PDF/Image data URL
  solutionPaperFileName?: string;
  solutionPaperFileType?: 'pdf' | 'image';
  solutionText?: string; // Raw answer key text
  isSolutionPublished: boolean; // Published status to students
  createdAt: string;
  description?: string;
}

export interface QuestionBreakdownItem {
  questionNum: string;
  marksObtained: number;
  maxMarks: number;
  comments: string;
}

export interface StudentTestSubmission {
  id: string;
  testId: string;
  testName: string;
  subjectId: string;
  studentName: string;
  studentDeviceId?: string;
  studentSessionId?: string;
  answerSheetUrl: string; // Photo or PDF uploaded by student
  answerSheetFileType?: 'pdf' | 'image';
  answerSheetPages?: string[]; // Array of page URLs for multi-file submissions (up to 15 pages)
  pageCount?: number;
  submittedAt: string;
  status: 'submitted' | 'evaluating' | 'checked';
  evaluatedAnswerSheetUrl?: string; // Red pen marked image/canvas URL
  scoreObtained?: number;
  totalMarks?: number;
  correctCount?: number;
  incorrectCount?: number;
  adminFeedback?: string;
  questionBreakdown?: QuestionBreakdownItem[];
  evaluatedAt?: string;
  evaluatedBy?: 'manual' | 'gemini_ai';
  isResultPublished: boolean; // Released to student view
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  imageUrl?: string; // Optional image / media banner URL or compressed base64
  attachmentUrl?: string; // Optional external link or attachment
  attachmentName?: string;
  category?: 'General' | 'Exam Alert' | 'Batch Announcement' | 'Urgent';
  targetBatch?: string; // e.g., 'All Students', 'Fasttrack SAQ Batch', 'Fasttrack LAQ Batch'
  createdAt: string; // ISO date string or formatted date
  isExpired?: boolean; // Expired status flag
  createdBy?: string;
}

