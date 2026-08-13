import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  updateDoc, 
  getDocs, 
  getDoc,
  onSnapshot, 
  writeBatch,
  query,
  limit,
  where
} from 'firebase/firestore';
import { db, isConfigured } from '../lib/firebase';
import { Subject, Chapter, MCQ, LAQ, Settings, StudentSession, BannedStudent, TestSeriesPaper, StudentTestSubmission, Notice } from '../types';
import { INITIAL_SUBJECTS, INITIAL_CHAPTERS, INITIAL_MCQS, INITIAL_LAQS } from '../data';
import { compressDataUrl } from './imageCompressor';
import { 
  saveSubjects, 
  saveChapters, 
  saveMCQs, 
  saveLAQs, 
  saveSettings,
  getStoredSubjects,
  getStoredChapters,
  getStoredMCQs,
  getStoredLAQs,
  getStoredSettings,
  getStoredTestPapers,
  saveTestPapers,
  getStoredSubmissions,
  saveSubmissions,
  getStoredNotices,
  saveNotices
} from './storage';

const COLLECTIONS = {
  SUBJECTS: 'subjects',
  CHAPTERS: 'chapters',
  MCQS: 'mcqs',
  LAQS: 'laqs',
  SETTINGS: 'settings',
  STUDENT_SESSIONS: 'student_sessions',
  BANNED_STUDENTS: 'banned_students',
  TEST_SERIES_PAPERS: 'test_series_papers',
  STUDENT_TEST_SUBMISSIONS: 'student_test_submissions',
  NOTICES: 'notices'
};

// Check if Firestore collections are empty, and if so, seed them with full WBBSE syllabus
export async function seedInitialFirestoreDataIfNeeded() {
  if (!db || !isConfigured) return;

  try {
    const mcqsRef = collection(db, COLLECTIONS.MCQS);
    const mcqSnap = await getDocs(query(mcqsRef, limit(1)));

    if (mcqSnap.empty) {
      console.log('[Firebase Seeding] Firestore database is empty. Starting initial seed of WBBSE syllabus...');

      // Seed subjects
      for (const sub of INITIAL_SUBJECTS) {
        await setDoc(doc(db, COLLECTIONS.SUBJECTS, sub.id), sub);
      }

      // Seed chapters in batches
      const chapterBatches: Chapter[][] = [];
      for (let i = 0; i < INITIAL_CHAPTERS.length; i += 400) {
        chapterBatches.push(INITIAL_CHAPTERS.slice(i, i + 400));
      }
      for (const batchItems of chapterBatches) {
        const batch = writeBatch(db);
        batchItems.forEach(ch => {
          batch.set(doc(db, COLLECTIONS.CHAPTERS, ch.id), ch);
        });
        await batch.commit();
      }

      // Seed MCQs in batches
      const mcqBatches: MCQ[][] = [];
      for (let i = 0; i < INITIAL_MCQS.length; i += 400) {
        mcqBatches.push(INITIAL_MCQS.slice(i, i + 400));
      }
      for (const batchItems of mcqBatches) {
        const batch = writeBatch(db);
        batchItems.forEach(m => {
          batch.set(doc(db, COLLECTIONS.MCQS, m.id), m);
        });
        await batch.commit();
      }

      // Seed LAQs in batches
      const laqBatches: LAQ[][] = [];
      for (let i = 0; i < INITIAL_LAQS.length; i += 400) {
        laqBatches.push(INITIAL_LAQS.slice(i, i + 400));
      }
      for (const batchItems of laqBatches) {
        const batch = writeBatch(db);
        batchItems.forEach(l => {
          batch.set(doc(db, COLLECTIONS.LAQS, l.id), l);
        });
        await batch.commit();
      }

      // Seed default settings
      await setDoc(doc(db, COLLECTIONS.SETTINGS, 'default'), {
        timerDuration: 8,
        isTimerEnabled: true,
        isAdminMode: false
      });

      console.log('[Firebase Seeding] Successfully completed seeding to Firestore!');
    }
  } catch (err) {
    console.error('[Firebase Seeding Error]:', err);
  }
}

// Subscribe to real-time updates across all core collections
export function subscribeToRealtimeFirestore(callbacks: {
  onSubjectsChange: (subs: Subject[]) => void;
  onChaptersChange: (chaps: Chapter[]) => void;
  onMcqsChange: (mcqs: MCQ[]) => void;
  onLaqsChange: (laqs: LAQ[]) => void;
  onSettingsChange?: (settings: Settings) => void;
  onSyncStatusChange?: (status: { isOnline: boolean; isSyncing: boolean; message: string }) => void;
}) {
  if (!db || !isConfigured) {
    callbacks.onSyncStatusChange?.({
      isOnline: false,
      isSyncing: false,
      message: 'Local Cache Mode'
    });
    return () => {};
  }

  callbacks.onSyncStatusChange?.({
    isOnline: true,
    isSyncing: true,
    message: 'Connecting Real-time Database...'
  });

  const unsubscribes: Array<() => void> = [];

  // 1. Subjects Listener
  try {
    const unsubSub = onSnapshot(collection(db, COLLECTIONS.SUBJECTS), (snapshot) => {
      const items: Subject[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Subject);
      });
      if (items.length > 0) {
        callbacks.onSubjectsChange(items);
        saveSubjects(items);
      }
    }, (err) => {
      console.warn('[Firestore Subject Listener Error]:', err);
    });
    unsubscribes.push(unsubSub);
  } catch (e) {
    console.error(e);
  }

  // 2. Chapters Listener
  try {
    const unsubChap = onSnapshot(collection(db, COLLECTIONS.CHAPTERS), (snapshot) => {
      const items: Chapter[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Chapter);
      });
      if (items.length > 0) {
        callbacks.onChaptersChange(items);
        saveChapters(items);
      }
    }, (err) => {
      console.warn('[Firestore Chapter Listener Error]:', err);
    });
    unsubscribes.push(unsubChap);
  } catch (e) {
    console.error(e);
  }

  // 3. MCQs Listener
  try {
    const unsubMcq = onSnapshot(collection(db, COLLECTIONS.MCQS), (snapshot) => {
      const items: MCQ[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() } as MCQ);
      });
      if (items.length > 0) {
        callbacks.onMcqsChange(items);
        saveMCQs(items);
      }
      callbacks.onSyncStatusChange?.({
        isOnline: true,
        isSyncing: false,
        message: 'Real-time Online'
      });
    }, (err) => {
      console.warn('[Firestore MCQ Listener Error]:', err);
      callbacks.onSyncStatusChange?.({
        isOnline: false,
        isSyncing: false,
        message: 'Offline Syncing'
      });
    });
    unsubscribes.push(unsubMcq);
  } catch (e) {
    console.error(e);
  }

  // 4. LAQs Listener
  try {
    const unsubLaq = onSnapshot(collection(db, COLLECTIONS.LAQS), (snapshot) => {
      const items: LAQ[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() } as LAQ);
      });
      if (items.length > 0) {
        callbacks.onLaqsChange(items);
        saveLAQs(items);
      }
    }, (err) => {
      console.warn('[Firestore LAQ Listener Error]:', err);
    });
    unsubscribes.push(unsubLaq);
  } catch (e) {
    console.error(e);
  }

  // 5. Settings Listener
  try {
    const unsubSettings = onSnapshot(doc(db, COLLECTIONS.SETTINGS, 'default'), (docSnap) => {
      if (docSnap.exists() && callbacks.onSettingsChange) {
        const data = docSnap.data() as Settings;
        callbacks.onSettingsChange(data);
        saveSettings(data);
      }
    });
    unsubscribes.push(unsubSettings);
  } catch (e) {
    console.error(e);
  }

  return () => {
    unsubscribes.forEach(unsub => unsub());
  };
}

// CRUD Operations
export async function addMCQToFirestore(mcqData: Omit<MCQ, 'id'>): Promise<string> {
  const id = `mcq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const newMcq: MCQ = { ...mcqData, id };
  if (db && isConfigured) {
    await setDoc(doc(db, COLLECTIONS.MCQS, id), newMcq);
  }
  return id;
}

export async function updateMCQInFirestore(id: string, updates: Partial<MCQ>): Promise<void> {
  if (db && isConfigured) {
    await updateDoc(doc(db, COLLECTIONS.MCQS, id), updates);
  }
}

export async function deleteMCQFromFirestore(id: string): Promise<void> {
  if (db && isConfigured) {
    await deleteDoc(doc(db, COLLECTIONS.MCQS, id));
  }
}

export async function addLAQToFirestore(laqData: Omit<LAQ, 'id'>): Promise<string> {
  const id = `laq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const newLaq: LAQ = { ...laqData, id };
  if (db && isConfigured) {
    await setDoc(doc(db, COLLECTIONS.LAQS, id), newLaq);
  }
  return id;
}

export async function updateLAQInFirestore(id: string, updates: Partial<LAQ>): Promise<void> {
  if (db && isConfigured) {
    await updateDoc(doc(db, COLLECTIONS.LAQS, id), updates);
  }
}

export async function deleteLAQFromFirestore(id: string): Promise<void> {
  if (db && isConfigured) {
    await deleteDoc(doc(db, COLLECTIONS.LAQS, id));
  }
}

export async function addSubjectToFirestore(sub: Subject): Promise<void> {
  if (db && isConfigured) {
    await setDoc(doc(db, COLLECTIONS.SUBJECTS, sub.id), sub);
  }
}

export async function deleteSubjectFromFirestore(id: string): Promise<void> {
  if (db && isConfigured) {
    await deleteDoc(doc(db, COLLECTIONS.SUBJECTS, id));
  }
}

export async function addChapterToFirestore(chap: Chapter): Promise<void> {
  if (db && isConfigured) {
    await setDoc(doc(db, COLLECTIONS.CHAPTERS, chap.id), chap);
  }
}

export async function deleteChapterFromFirestore(id: string): Promise<void> {
  if (db && isConfigured) {
    await deleteDoc(doc(db, COLLECTIONS.CHAPTERS, id));
  }
}

export async function bulkAddMCQsToFirestore(mcqList: Omit<MCQ, 'id'>[]): Promise<number> {
  if (!db || !isConfigured || mcqList.length === 0) return 0;
  
  const batches = [];
  for (let i = 0; i < mcqList.length; i += 400) {
    batches.push(mcqList.slice(i, i + 400));
  }

  let totalAdded = 0;
  for (const chunk of batches) {
    const batch = writeBatch(db);
    chunk.forEach(item => {
      const id = `mcq_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      batch.set(doc(db, COLLECTIONS.MCQS, id), { ...item, id });
      totalAdded++;
    });
    await batch.commit();
  }
  return totalAdded;
}

export async function bulkAddLAQsToFirestore(laqList: Omit<LAQ, 'id'>[]): Promise<number> {
  if (!db || !isConfigured || laqList.length === 0) return 0;

  const batches = [];
  for (let i = 0; i < laqList.length; i += 400) {
    batches.push(laqList.slice(i, i + 400));
  }

  let totalAdded = 0;
  for (const chunk of batches) {
    const batch = writeBatch(db);
    chunk.forEach(item => {
      const id = `laq_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      batch.set(doc(db, COLLECTIONS.LAQS, id), { ...item, id });
      totalAdded++;
    });
    await batch.commit();
  }
  return totalAdded;
}

export async function updateSettingsInFirestore(settings: Settings): Promise<void> {
  if (db && isConfigured) {
    await setDoc(doc(db, COLLECTIONS.SETTINGS, 'default'), settings);
  }
}

// ==================== STUDENT SESSIONS & USER MANAGEMENT ====================

export async function checkIsStudentBanned(studentName: string, deviceId?: string): Promise<boolean> {
  if (!db || !isConfigured) return false;
  try {
    // 1. Check by deviceId if provided
    if (deviceId) {
      const devDocRef = doc(db, COLLECTIONS.BANNED_STUDENTS, `dev_${deviceId}`);
      const devSnap = await getDoc(devDocRef);
      if (devSnap.exists()) return true;

      const qDev = query(collection(db, COLLECTIONS.BANNED_STUDENTS), where('deviceId', '==', deviceId));
      const qDevSnap = await getDocs(qDev);
      if (!qDevSnap.empty) return true;
    }

    // 2. Check by name if provided
    if (studentName && studentName.trim()) {
      const clean = studentName.trim().toLowerCase();
      const docRef = doc(db, COLLECTIONS.BANNED_STUDENTS, `name_${clean}`);
      const snap = await getDoc(docRef);
      if (snap.exists()) return true;

      const qName = query(collection(db, COLLECTIONS.BANNED_STUDENTS), where('name', '==', studentName.trim()));
      const qNameSnap = await getDocs(qName);
      if (!qNameSnap.empty) return true;
    }

    return false;
  } catch (err) {
    console.warn('[Firebase] Error checking ban status:', err);
    return false;
  }
}

export async function registerStudentSessionInFirestore(
  studentName: string,
  deviceId: string,
  deviceInfo: string,
  passwordEncrypted?: string
): Promise<StudentSession> {
  const now = new Date();
  const formattedTime = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const session: StudentSession = {
    id: sessionId,
    name: studentName.trim() || 'WBBSE Aspirant',
    passwordEncrypted: passwordEncrypted || '',
    deviceId: deviceId || 'DEV-UNKNOWN',
    deviceInfo: deviceInfo || 'Standard Browser',
    loginTime: formattedTime,
    lastActiveTime: now.toISOString(),
    status: 'active',
    banned: false
  };

  if (db && isConfigured) {
    try {
      await setDoc(doc(db, COLLECTIONS.STUDENT_SESSIONS, sessionId), session);
    } catch (err) {
      console.warn('[Firebase] Failed to register student session:', err);
    }
  }

  return session;
}

export async function updateStudentSessionStatusInFirestore(
  sessionId: string, 
  status: 'active' | 'offline' | 'logged_out'
): Promise<void> {
  if (!db || !isConfigured || !sessionId) return;
  try {
    const ref = doc(db, COLLECTIONS.STUDENT_SESSIONS, sessionId);
    await updateDoc(ref, {
      status,
      lastActiveTime: new Date().toISOString()
    });
  } catch (err) {
    console.warn('[Firebase] Error updating session status:', err);
  }
}

export function subscribeToStudentSessions(callback: (sessions: StudentSession[]) => void): () => void {
  if (!db || !isConfigured) return () => {};

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.STUDENT_SESSIONS), (snapshot) => {
      const items: StudentSession[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as StudentSession);
      });
      // Sort newest logins first
      items.sort((a, b) => new Date(b.lastActiveTime || 0).getTime() - new Date(a.lastActiveTime || 0).getTime());
      callback(items);
    }, (err) => {
      console.warn('[Firestore Student Sessions Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

export function subscribeToBannedStudents(callback: (bannedList: BannedStudent[]) => void): () => void {
  if (!db || !isConfigured) return () => {};

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.BANNED_STUDENTS), (snapshot) => {
      const items: BannedStudent[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as BannedStudent);
      });
      callback(items);
    }, (err) => {
      console.warn('[Firestore Banned Students Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

export function subscribeToSingleSession(
  sessionId: string, 
  callback: (session: StudentSession | null) => void
): () => void {
  if (!db || !isConfigured || !sessionId) return () => {};

  try {
    const docRef = doc(db, COLLECTIONS.STUDENT_SESSIONS, sessionId);
    const unsub = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ id: docSnap.id, ...docSnap.data() } as StudentSession);
      } else {
        callback(null);
      }
    }, (err) => {
      console.warn('[Firestore Single Session Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

export async function forceLogoutStudentInFirestore(sessionId: string): Promise<void> {
  if (!db || !isConfigured || !sessionId) return;
  try {
    const ref = doc(db, COLLECTIONS.STUDENT_SESSIONS, sessionId);
    await updateDoc(ref, {
      status: 'logged_out',
      lastActiveTime: new Date().toISOString()
    });
  } catch (err) {
    console.error('[Firebase] Force logout failed:', err);
  }
}

export async function banStudentInFirestore(
  studentName: string, 
  deviceId?: string,
  sessionId?: string,
  deviceInfo?: string
): Promise<void> {
  if (!db || !isConfigured) return;

  const cleanName = studentName ? studentName.trim() : 'Banned Student';
  const cleanDevId = deviceId || 'DEV-GENERIC';
  const docId = `dev_${cleanDevId}`;

  const bannedRecord: BannedStudent = {
    id: docId,
    name: cleanName,
    deviceId: cleanDevId,
    deviceInfo: deviceInfo || 'Banned Device',
    bannedAt: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
    reason: 'Permanently Banned by Admin'
  };

  try {
    // 1. Add to banned_students
    await setDoc(doc(db, COLLECTIONS.BANNED_STUDENTS, docId), bannedRecord);

    // Also store by name_ cleanName if name is present
    if (cleanName && cleanName !== 'Banned Student') {
      const nameDocId = `name_${cleanName.toLowerCase()}`;
      await setDoc(doc(db, COLLECTIONS.BANNED_STUDENTS, nameDocId), bannedRecord);
    }

    // 2. Terminate session if provided
    if (sessionId) {
      const ref = doc(db, COLLECTIONS.STUDENT_SESSIONS, sessionId);
      await updateDoc(ref, {
        status: 'logged_out',
        banned: true,
        lastActiveTime: new Date().toISOString()
      });
    }

    // 3. Update all existing sessions for this deviceId or name to banned & logged_out
    const batch = writeBatch(db);
    if (cleanDevId && cleanDevId !== 'DEV-GENERIC') {
      const qDev = query(collection(db, COLLECTIONS.STUDENT_SESSIONS), where('deviceId', '==', cleanDevId));
      const snapDev = await getDocs(qDev);
      snapDev.forEach((d) => {
        batch.update(d.ref, { status: 'logged_out', banned: true, lastActiveTime: new Date().toISOString() });
      });
    }
    if (cleanName && cleanName !== 'Banned Student') {
      const qName = query(collection(db, COLLECTIONS.STUDENT_SESSIONS), where('name', '==', cleanName));
      const snapName = await getDocs(qName);
      snapName.forEach((d) => {
        batch.update(d.ref, { status: 'logged_out', banned: true, lastActiveTime: new Date().toISOString() });
      });
    }
    await batch.commit();
  } catch (err) {
    console.error('[Firebase] Ban student/device failed:', err);
  }
}

export async function unbanStudentInFirestore(studentName: string, deviceId?: string): Promise<void> {
  if (!db || !isConfigured) return;

  try {
    const batch = writeBatch(db);

    // Remove by deviceId
    if (deviceId) {
      batch.delete(doc(db, COLLECTIONS.BANNED_STUDENTS, `dev_${deviceId}`));
      const qDev = query(collection(db, COLLECTIONS.BANNED_STUDENTS), where('deviceId', '==', deviceId));
      const snapDev = await getDocs(qDev);
      snapDev.forEach((d) => batch.delete(d.ref));
    }

    // Remove by name
    if (studentName) {
      const cleanName = studentName.trim().toLowerCase();
      batch.delete(doc(db, COLLECTIONS.BANNED_STUDENTS, `name_${cleanName}`));
      const qName = query(collection(db, COLLECTIONS.BANNED_STUDENTS), where('name', '==', studentName.trim()));
      const snapName = await getDocs(qName);
      snapName.forEach((d) => batch.delete(d.ref));
    }

    await batch.commit();
  } catch (err) {
    console.error('[Firebase] Unban student/device failed:', err);
  }
}

// ==================== TEST SERIES & EVALUATION SYSTEM ====================

export function subscribeToTestSeriesPapers(callback: (papers: TestSeriesPaper[]) => void): () => void {
  // Emit local cache immediately for instant response
  const local = getStoredTestPapers();
  if (local.length > 0) {
    callback(local);
  }

  if (!db || !isConfigured) return () => {};

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.TEST_SERIES_PAPERS), (snapshot) => {
      const items: TestSeriesPaper[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as TestSeriesPaper);
      });
      items.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime() || 0;
        const timeB = new Date(b.createdAt || 0).getTime() || 0;
        return timeB - timeA;
      });
      saveTestPapers(items);
      callback(items);
    }, (err) => {
      console.warn('[Firestore Test Series Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

function cleanUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const result: Record<string, any> = {};
  Object.keys(obj).forEach((key) => {
    if (obj[key] !== undefined && obj[key] !== null) {
      result[key] = obj[key];
    }
  });
  return result;
}

export async function addTestSeriesPaperToFirestore(paperData: Omit<TestSeriesPaper, 'id'>): Promise<string> {
  const id = `test_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  let paper = cleanUndefined({ ...paperData, id }) as TestSeriesPaper;

  if (paper.testPaperUrl && paper.testPaperUrl.startsWith('data:image/')) {
    paper.testPaperUrl = await compressDataUrl(paper.testPaperUrl);
  }
  if (paper.solutionPaperUrl && paper.solutionPaperUrl.startsWith('data:image/')) {
    paper.solutionPaperUrl = await compressDataUrl(paper.solutionPaperUrl);
  }

  const currentLocal = getStoredTestPapers();
  const updatedLocal = [paper, ...currentLocal.filter(p => p.id !== id)];
  saveTestPapers(updatedLocal);

  if (db && isConfigured) {
    try {
      await setDoc(doc(db, COLLECTIONS.TEST_SERIES_PAPERS, id), paper);
    } catch (err) {
      console.error('[Firestore Add Test Paper Error]:', err);
    }
  }
  return id;
}

export async function updateTestSeriesPaperInFirestore(id: string, updates: Partial<TestSeriesPaper>): Promise<void> {
  let cleanUpdates = cleanUndefined(updates);
  if (cleanUpdates.testPaperUrl && cleanUpdates.testPaperUrl.startsWith('data:image/')) {
    cleanUpdates.testPaperUrl = await compressDataUrl(cleanUpdates.testPaperUrl);
  }
  if (cleanUpdates.solutionPaperUrl && cleanUpdates.solutionPaperUrl.startsWith('data:image/')) {
    cleanUpdates.solutionPaperUrl = await compressDataUrl(cleanUpdates.solutionPaperUrl);
  }

  const currentLocal = getStoredTestPapers();
  const updatedLocal = currentLocal.map(p => p.id === id ? { ...p, ...cleanUpdates } : p);
  saveTestPapers(updatedLocal);

  if (db && isConfigured && id) {
    if (Object.keys(cleanUpdates).length > 0) {
      try {
        await updateDoc(doc(db, COLLECTIONS.TEST_SERIES_PAPERS, id), cleanUpdates);
      } catch (err) {
        console.error('[Firestore Update Test Paper Error]:', err);
      }
    }
  }
}

export async function deleteTestSeriesPaperFromFirestore(id: string): Promise<void> {
  const currentLocal = getStoredTestPapers();
  const updatedLocal = currentLocal.filter(p => p.id !== id);
  saveTestPapers(updatedLocal);

  if (db && isConfigured && id) {
    try {
      await deleteDoc(doc(db, COLLECTIONS.TEST_SERIES_PAPERS, id));
    } catch (err) {
      console.error('[Firestore Delete Test Paper Error]:', err);
    }
  }
}

export function subscribeToStudentSubmissions(callback: (submissions: StudentTestSubmission[]) => void): () => void {
  // Emit local cache immediately so UI is updated without waiting
  const local = getStoredSubmissions();
  if (local.length > 0) {
    callback(local);
  }

  if (!db || !isConfigured) return () => {};

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.STUDENT_TEST_SUBMISSIONS), (snapshot) => {
      const items: StudentTestSubmission[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as StudentTestSubmission);
      });
      items.sort((a, b) => {
        const timeA = new Date(a.submittedAt || 0).getTime() || 0;
        const timeB = new Date(b.submittedAt || 0).getTime() || 0;
        return timeB - timeA;
      });
      saveSubmissions(items);
      callback(items);
    }, (err) => {
      console.warn('[Firestore Submissions Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

export async function addStudentSubmissionToFirestore(subData: Omit<StudentTestSubmission, 'id'>): Promise<string> {
  const id = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  let sub = cleanUndefined({ ...subData, id }) as StudentTestSubmission;

  if (sub.answerSheetUrl && sub.answerSheetUrl.startsWith('data:image/')) {
    sub.answerSheetUrl = await compressDataUrl(sub.answerSheetUrl);
  }
  if (sub.evaluatedAnswerSheetUrl && sub.evaluatedAnswerSheetUrl.startsWith('data:image/')) {
    sub.evaluatedAnswerSheetUrl = await compressDataUrl(sub.evaluatedAnswerSheetUrl);
  }

  // Save to local cache immediately so it instantly appears in Admin Panel and Student view
  const currentLocal = getStoredSubmissions();
  const updatedLocal = [sub, ...currentLocal.filter(s => s.id !== id)];
  saveSubmissions(updatedLocal);

  if (db && isConfigured) {
    try {
      await setDoc(doc(db, COLLECTIONS.STUDENT_TEST_SUBMISSIONS, id), sub);
    } catch (err) {
      console.error('[Firestore Add Submission Error]:', err);
    }
  }
  return id;
}

export async function updateStudentSubmissionInFirestore(id: string, updates: Partial<StudentTestSubmission>): Promise<void> {
  let cleanUpdates = cleanUndefined(updates);
  if (cleanUpdates.answerSheetUrl && cleanUpdates.answerSheetUrl.startsWith('data:image/')) {
    cleanUpdates.answerSheetUrl = await compressDataUrl(cleanUpdates.answerSheetUrl);
  }
  if (cleanUpdates.evaluatedAnswerSheetUrl && cleanUpdates.evaluatedAnswerSheetUrl.startsWith('data:image/')) {
    cleanUpdates.evaluatedAnswerSheetUrl = await compressDataUrl(cleanUpdates.evaluatedAnswerSheetUrl);
  }

  const currentLocal = getStoredSubmissions();
  const updatedLocal = currentLocal.map(s => s.id === id ? { ...s, ...cleanUpdates } : s);
  saveSubmissions(updatedLocal);

  if (db && isConfigured && id) {
    if (Object.keys(cleanUpdates).length > 0) {
      try {
        await updateDoc(doc(db, COLLECTIONS.STUDENT_TEST_SUBMISSIONS, id), cleanUpdates);
      } catch (err) {
        console.error('[Firestore Update Submission Error]:', err);
      }
    }
  }
}

export async function deleteStudentSubmissionFromFirestore(id: string): Promise<void> {
  const currentLocal = getStoredSubmissions();
  const updatedLocal = currentLocal.filter(s => s.id !== id);
  saveSubmissions(updatedLocal);

  if (db && isConfigured && id) {
    try {
      await deleteDoc(doc(db, COLLECTIONS.STUDENT_TEST_SUBMISSIONS, id));
    } catch (err) {
      console.error('[Firestore Delete Submission Error]:', err);
    }
  }
}

// Aliases for clean imports
export const subscribeToTestPapers = subscribeToTestSeriesPapers;
export const addTestPaperToFirestore = addTestSeriesPaperToFirestore;
export const updateTestPaperInFirestore = updateTestSeriesPaperInFirestore;
export const deleteTestPaperFromFirestore = deleteTestSeriesPaperFromFirestore;
export const addStudentTestSubmissionToFirestore = addStudentSubmissionToFirestore;
export const updateStudentTestSubmissionInFirestore = updateStudentSubmissionInFirestore;
export const deleteStudentTestSubmissionFromFirestore = deleteStudentSubmissionFromFirestore;

// ==================== NOTICES & ANNOUNCEMENTS SYSTEM ====================

export function subscribeToNotices(callback: (notices: Notice[]) => void): () => void {
  // Emit local cache immediately for instant render
  const local = getStoredNotices();
  if (local.length > 0) {
    callback(local);
  }

  if (!db || !isConfigured) return () => {};

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.NOTICES), (snapshot) => {
      const items: Notice[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Notice);
      });
      // Sort newest notices first
      items.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime() || 0;
        const timeB = new Date(b.createdAt || 0).getTime() || 0;
        return timeB - timeA;
      });
      saveNotices(items);
      callback(items);
    }, (err) => {
      console.warn('[Firestore Notice Listener Error]:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

export async function addNoticeToFirestore(noticeData: Omit<Notice, 'id'>): Promise<string> {
  const id = `notice_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  let notice = cleanUndefined({ ...noticeData, id }) as Notice;

  if (notice.imageUrl && notice.imageUrl.startsWith('data:image/')) {
    notice.imageUrl = await compressDataUrl(notice.imageUrl);
  }

  const currentLocal = getStoredNotices();
  const updatedLocal = [notice, ...currentLocal.filter(n => n.id !== id)];
  saveNotices(updatedLocal);

  if (db && isConfigured) {
    try {
      await setDoc(doc(db, COLLECTIONS.NOTICES, id), notice);
    } catch (err) {
      console.error('[Firestore Add Notice Error]:', err);
    }
  }
  return id;
}

export async function updateNoticeInFirestore(id: string, updates: Partial<Notice>): Promise<void> {
  let cleanUpdates = cleanUndefined(updates);
  if (cleanUpdates.imageUrl && cleanUpdates.imageUrl.startsWith('data:image/')) {
    cleanUpdates.imageUrl = await compressDataUrl(cleanUpdates.imageUrl);
  }

  const currentLocal = getStoredNotices();
  const updatedLocal = currentLocal.map(n => n.id === id ? { ...n, ...cleanUpdates } : n);
  saveNotices(updatedLocal);

  if (db && isConfigured && id) {
    if (Object.keys(cleanUpdates).length > 0) {
      try {
        await updateDoc(doc(db, COLLECTIONS.NOTICES, id), cleanUpdates);
      } catch (err) {
        console.error('[Firestore Update Notice Error]:', err);
      }
    }
  }
}

export async function deleteNoticeFromFirestore(id: string): Promise<void> {
  const currentLocal = getStoredNotices();
  const updatedLocal = currentLocal.filter(n => n.id !== id);
  saveNotices(updatedLocal);

  if (db && isConfigured && id) {
    try {
      await deleteDoc(doc(db, COLLECTIONS.NOTICES, id));
    } catch (err) {
      console.error('[Firestore Delete Notice Error]:', err);
    }
  }
}




