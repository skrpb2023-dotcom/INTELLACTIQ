import { Subject, Chapter, MCQ, LAQ, DoubtItem, Settings, TestSeriesPaper, StudentTestSubmission, Notice } from '../types';
import { INITIAL_SUBJECTS, INITIAL_CHAPTERS, INITIAL_MCQS, INITIAL_LAQS } from '../data';

const KEYS = {
  SUBJECTS: 'intellactiq_subjects',
  CHAPTERS: 'intellactiq_chapters',
  MCQS: 'intellactiq_mcqs',
  LAQS: 'intellactiq_laqs',
  DOUBTS: 'intellactiq_doubts',
  SETTINGS: 'intellactiq_settings',
  STATS: 'intellactiq_stats',
  USERNAME: 'intellactiq_username',
  TEST_PAPERS: 'intellactiq_test_papers',
  SUBMISSIONS: 'intellactiq_submissions',
  NOTICES: 'intellactiq_notices',
  READ_NOTICES: 'intellactiq_read_notice_ids'
};


export interface AppStats {
  quizzesTaken: number;
  mcqAnswered: number;
  mcqCorrect: number;
  laqReviewed: number;
  activityDates?: string[];
}

const DEFAULT_SETTINGS: Settings = {
  timerDuration: 8,
  isTimerEnabled: true,
  isAdminMode: false
};

const DEFAULT_STATS: AppStats = {
  quizzesTaken: 0,
  mcqAnswered: 0,
  mcqCorrect: 0,
  laqReviewed: 0,
  activityDates: []
};

function safeSetItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn(`[LocalStorage Quota Exceeded] Unable to save item for key: ${key}`, e);
  }
}

export function getStoredSubjects(): Subject[] {
  const data = localStorage.getItem(KEYS.SUBJECTS);
  if (!data) {
    safeSetItem(KEYS.SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    return INITIAL_SUBJECTS;
  }
  try {
    const parsed = JSON.parse(data) as Subject[];
    const missingSubjects = INITIAL_SUBJECTS.filter(s => !parsed.some(p => p.id === s.id));
    if (missingSubjects.length > 0) {
      const updated = [...parsed, ...missingSubjects];
      saveSubjects(updated);
      return updated;
    }
    return parsed;
  } catch {
    return INITIAL_SUBJECTS;
  }
}

export function getStoredChapters(): Chapter[] {
  const data = localStorage.getItem(KEYS.CHAPTERS);
  if (!data) {
    safeSetItem(KEYS.CHAPTERS, JSON.stringify(INITIAL_CHAPTERS));
    return INITIAL_CHAPTERS;
  }
  try {
    const parsed = JSON.parse(data) as Chapter[];
    if (parsed.length < INITIAL_CHAPTERS.length || parsed.some(p => p.id === 'lang1-1')) {
      safeSetItem(KEYS.CHAPTERS, JSON.stringify(INITIAL_CHAPTERS));
      return INITIAL_CHAPTERS;
    }
    return parsed;
  } catch {
    return INITIAL_CHAPTERS;
  }
}

export function getStoredMCQs(): MCQ[] {
  const data = localStorage.getItem(KEYS.MCQS);
  if (!data) {
    safeSetItem(KEYS.MCQS, JSON.stringify(INITIAL_MCQS));
    return INITIAL_MCQS;
  }
  try {
    let parsed = JSON.parse(data) as MCQ[];
    parsed = parsed.map(m => {
      const fresh = INITIAL_MCQS.find(init => init.id === m.id);
      return fresh ? fresh : m;
    });

    const missingMcqs = INITIAL_MCQS.filter(m => !parsed.some(p => p.id === m.id));
    if (missingMcqs.length > 0) {
      const updated = [...parsed, ...missingMcqs];
      saveMCQs(updated);
      return updated;
    }
    
    saveMCQs(parsed);
    return parsed;
  } catch {
    return INITIAL_MCQS;
  }
}

export function getStoredLAQs(): LAQ[] {
  const data = localStorage.getItem(KEYS.LAQS);
  if (!data) {
    safeSetItem(KEYS.LAQS, JSON.stringify(INITIAL_LAQS));
    return INITIAL_LAQS;
  }
  try {
    let parsed = JSON.parse(data) as LAQ[];
    parsed = parsed.map(l => {
      const fresh = INITIAL_LAQS.find(init => init.id === l.id);
      return fresh ? fresh : l;
    });

    const missingLaqs = INITIAL_LAQS.filter(l => !parsed.some(p => p.id === l.id));
    if (missingLaqs.length > 0) {
      const updated = [...parsed, ...missingLaqs];
      saveLAQs(updated);
      return updated;
    }

    saveLAQs(parsed);
    return parsed;
  } catch {
    return INITIAL_LAQS;
  }
}

export function getStoredDoubts(): DoubtItem[] {
  const data = localStorage.getItem(KEYS.DOUBTS);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function getStoredSettings(): Settings {
  const data = localStorage.getItem(KEYS.SETTINGS);
  if (!data) {
    safeSetItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    return DEFAULT_SETTINGS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function getStoredStats(): AppStats {
  const data = localStorage.getItem(KEYS.STATS);
  if (!data) {
    safeSetItem(KEYS.STATS, JSON.stringify(DEFAULT_STATS));
    return DEFAULT_STATS;
  }
  try {
    const parsed = JSON.parse(data) as AppStats;
    if (!parsed.activityDates) {
      parsed.activityDates = [];
    }
    return parsed;
  } catch {
    return DEFAULT_STATS;
  }
}

export function getStoredUsername(): string {
  const name = localStorage.getItem(KEYS.USERNAME);
  if (!name) {
    const defaultName = "WBBSE Aspirant";
    safeSetItem(KEYS.USERNAME, defaultName);
    return defaultName;
  }
  return name;
}

export function saveUsername(name: string) {
  safeSetItem(KEYS.USERNAME, name);
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateStreak(activityDates?: string[]): { streak: number; isActiveToday: boolean } {
  if (!activityDates || activityDates.length === 0) {
    return { streak: 0, isActiveToday: false };
  }

  const uniqueDates = Array.from(new Set(activityDates.filter(Boolean)));
  const todayStr = getLocalDateString();
  const today = new Date(todayStr);
  const isActiveToday = uniqueDates.includes(todayStr);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterday);
  const isActiveYesterday = uniqueDates.includes(yesterdayStr);

  if (!isActiveToday && !isActiveYesterday) {
    return { streak: 0, isActiveToday: false };
  }

  const currentCheckingDate = isActiveToday ? today : yesterday;
  let streak = 0;

  // Safeguard against infinite loops in date backtracking
  let safetyLimit = 10000;
  while (safetyLimit > 0) {
    const checkStr = getLocalDateString(currentCheckingDate);
    if (uniqueDates.includes(checkStr)) {
      streak++;
      currentCheckingDate.setDate(currentCheckingDate.getDate() - 1);
      safetyLimit--;
    } else {
      break;
    }
  }

  return { streak, isActiveToday };
}

export function saveSubjects(subjects: Subject[]) {
  safeSetItem(KEYS.SUBJECTS, JSON.stringify(subjects));
}

export function saveChapters(chapters: Chapter[]) {
  safeSetItem(KEYS.CHAPTERS, JSON.stringify(chapters));
}

export function saveMCQs(mcqs: MCQ[]) {
  safeSetItem(KEYS.MCQS, JSON.stringify(mcqs));
}

export function saveLAQs(laqs: LAQ[]) {
  safeSetItem(KEYS.LAQS, JSON.stringify(laqs));
}

export function saveDoubts(doubts: DoubtItem[]) {
  safeSetItem(KEYS.DOUBTS, JSON.stringify(doubts));
}

export function saveSettings(settings: Settings) {
  safeSetItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function saveStats(stats: AppStats) {
  safeSetItem(KEYS.STATS, JSON.stringify(stats));
}

export function getStoredTestPapers(): TestSeriesPaper[] {
  const data = localStorage.getItem(KEYS.TEST_PAPERS);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveTestPapers(papers: TestSeriesPaper[]) {
  try {
    localStorage.setItem(KEYS.TEST_PAPERS, JSON.stringify(papers));
  } catch (e) {
    console.warn('[LocalStorage Quota Exceeded] Truncating large attachments in test papers cache');
    try {
      // Strip large base64 URLs (>20KB) for cache
      const cleanPapers = papers.map(p => ({
        ...p,
        testPaperUrl: p.testPaperUrl && p.testPaperUrl.length > 20000 ? '' : p.testPaperUrl,
        solutionPaperUrl: p.solutionPaperUrl && p.solutionPaperUrl.length > 20000 ? '' : p.solutionPaperUrl
      }));
      localStorage.setItem(KEYS.TEST_PAPERS, JSON.stringify(cleanPapers));
    } catch {
      // Ignore if quota is completely exhausted
    }
  }
}

// In-memory attachment cache for large base64 files
const inMemoryAttachmentCache = new Map<string, { answerSheetUrl?: string; evaluatedAnswerSheetUrl?: string }>();

export function getStoredSubmissions(): StudentTestSubmission[] {
  const data = localStorage.getItem(KEYS.SUBMISSIONS);
  let list: StudentTestSubmission[] = [];
  if (data) {
    try {
      list = JSON.parse(data);
    } catch {
      list = [];
    }
  }

  // Restore attachments from in-memory cache if lost in localStorage
  return list.map(sub => {
    const cached = inMemoryAttachmentCache.get(sub.id);
    return {
      ...sub,
      answerSheetUrl: sub.answerSheetUrl || cached?.answerSheetUrl || '',
      evaluatedAnswerSheetUrl: sub.evaluatedAnswerSheetUrl || cached?.evaluatedAnswerSheetUrl || ''
    };
  });
}

export function saveSubmissions(submissions: StudentTestSubmission[]) {
  // Update in-memory cache with full URLs
  submissions.forEach(s => {
    const existing = inMemoryAttachmentCache.get(s.id) || {};
    inMemoryAttachmentCache.set(s.id, {
      answerSheetUrl: s.answerSheetUrl || existing.answerSheetUrl || '',
      evaluatedAnswerSheetUrl: s.evaluatedAnswerSheetUrl || existing.evaluatedAnswerSheetUrl || ''
    });
  });

  try {
    localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify(submissions));
  } catch (e) {
    console.warn('[LocalStorage Quota Exceeded] Truncating large attachments in submissions cache');
    try {
      // Strip large base64 URLs (>20KB) for localStorage cache only
      const cleanSubmissions = submissions.map(s => ({
        ...s,
        answerSheetUrl: s.answerSheetUrl && s.answerSheetUrl.length > 20000 ? '' : s.answerSheetUrl,
        evaluatedAnswerSheetUrl: s.evaluatedAnswerSheetUrl && s.evaluatedAnswerSheetUrl.length > 20000 ? '' : s.evaluatedAnswerSheetUrl
      }));
      localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify(cleanSubmissions));
    } catch {
      // Ignore if quota is completely exhausted
    }
  }
}

export function clearAllAndReset() {
  localStorage.removeItem(KEYS.SUBJECTS);
  localStorage.removeItem(KEYS.CHAPTERS);
  localStorage.removeItem(KEYS.MCQS);
  localStorage.removeItem(KEYS.LAQS);
  localStorage.removeItem(KEYS.DOUBTS);
  localStorage.removeItem(KEYS.SETTINGS);
  localStorage.removeItem(KEYS.STATS);
  localStorage.removeItem(KEYS.USERNAME);
  
  // Re-seed on next load
  return {
    subjects: INITIAL_SUBJECTS,
    chapters: INITIAL_CHAPTERS,
    mcqs: INITIAL_MCQS,
    laqs: INITIAL_LAQS,
    doubts: [],
    settings: DEFAULT_SETTINGS,
    stats: DEFAULT_STATS,
    userName: "WBBSE Aspirant"
  };
}

export function getStoredNotices(): Notice[] {
  const data = localStorage.getItem(KEYS.NOTICES);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveNotices(notices: Notice[]) {
  try {
    localStorage.setItem(KEYS.NOTICES, JSON.stringify(notices));
  } catch (e) {
    console.warn('[LocalStorage Quota Exceeded] Truncating notice image attachments');
    try {
      const cleanNotices = notices.map(n => ({
        ...n,
        imageUrl: n.imageUrl && n.imageUrl.length > 20000 ? '' : n.imageUrl
      }));
      localStorage.setItem(KEYS.NOTICES, JSON.stringify(cleanNotices));
    } catch {
      // Ignore
    }
  }
}

export function getStoredReadNoticeIds(): string[] {
  const data = localStorage.getItem(KEYS.READ_NOTICES);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveReadNoticeIds(ids: string[]) {
  try {
    localStorage.setItem(KEYS.READ_NOTICES, JSON.stringify(Array.from(new Set(ids))));
  } catch (e) {
    console.warn('[LocalStorage] Error saving read notice IDs:', e);
  }
}

export function markNoticeAsRead(noticeId: string): string[] {
  const existing = getStoredReadNoticeIds();
  if (!existing.includes(noticeId)) {
    const updated = [...existing, noticeId];
    saveReadNoticeIds(updated);
    return updated;
  }
  return existing;
}

