import { useState, useEffect } from 'react';
import { Subject, Chapter, MCQ, LAQ, DoubtItem, Settings, StudentSession, BannedStudent, TestSeriesPaper, StudentTestSubmission, Notice } from './types';
import { Icon } from './components/Icons';
import { QuizEngine } from './components/QuizEngine';
import { LAQEngine } from './components/LAQEngine';
import { LoginGate } from './components/LoginGate';
import { DoubtPanel } from './components/DoubtPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { AdminPanel } from './components/AdminPanel';
import { StudentTestSeriesView } from './components/StudentTestSeriesView';
import { DynamicStatsSection } from './components/DynamicStatsSection';
import { NotificationDrawer } from './components/NotificationDrawer';
import { motion, AnimatePresence } from 'motion/react';
import { getOrCreateDeviceId, getDeviceSummary } from './utils/deviceFingerprint';
import { getStudentAccount, saveStudentAccount } from './utils/studentAuth';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { 
  getStoredSubjects, 
  getStoredChapters, 
  getStoredMCQs, 
  getStoredLAQs, 
  getStoredDoubts, 
  getStoredSettings, 
  getStoredStats,
  saveSubjects,
  saveChapters,
  saveMCQs,
  saveLAQs,
  saveDoubts,
  saveSettings,
  saveStats,
  clearAllAndReset,
  getStoredUsername,
  saveUsername,
  getLocalDateString,
  calculateStreak,
  getStoredNotices,
  saveNotices,
  getStoredReadNoticeIds,
  saveReadNoticeIds,
  markNoticeAsRead,
  AppStats
} from './utils/storage';
import {
  seedInitialFirestoreDataIfNeeded,
  subscribeToRealtimeFirestore,
  addMCQToFirestore,
  deleteMCQFromFirestore,
  addLAQToFirestore,
  deleteLAQFromFirestore,
  addSubjectToFirestore,
  addChapterToFirestore,
  bulkAddMCQsToFirestore,
  bulkAddLAQsToFirestore,
  updateSettingsInFirestore,
  registerStudentSessionInFirestore,
  updateStudentSessionStatusInFirestore,
  subscribeToStudentSessions,
  subscribeToBannedStudents,
  subscribeToSingleSession,
  forceLogoutStudentInFirestore,
  banStudentInFirestore,
  unbanStudentInFirestore,
  addTestPaperToFirestore,
  updateTestPaperInFirestore,
  deleteTestPaperFromFirestore,
  subscribeToTestPapers,
  addStudentTestSubmissionToFirestore,
  updateStudentTestSubmissionInFirestore,
  deleteStudentTestSubmissionFromFirestore,
  subscribeToStudentSubmissions,
  subscribeToNotices,
  addNoticeToFirestore,
  updateNoticeInFirestore,
  deleteNoticeFromFirestore
} from './utils/firebaseStorage';

type AppView = 'DASHBOARD' | 'TEST_SERIES' | 'SUBJECTS' | 'CHAPTERS' | 'QUIZ' | 'LAQ' | 'DOUBTS' | 'SETTINGS' | 'ADMIN' | 'SCORE_CARD';

// Generate dynamic 7-day effort graph based on activity dates and historical answered quantities
const getWeeklyActivityData = (activityDates?: string[], totalMcqAnswered: number = 0) => {
  const data = [];
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = getLocalDateString(d);
    const dayName = daysOfWeek[d.getDay()];
    
    let count = 0;
    if (activityDates) {
      count = activityDates.filter(date => date === dateStr).length;
    }

    if (count === 0 && activityDates && activityDates.includes(dateStr)) {
      count = 5; // standard fallback baseline
    }

    data.push({
      day: dayName,
      date: dateStr,
      mcqs: count,
    });
  }

  const totalInChart = data.reduce((sum, item) => sum + item.mcqs, 0);
  if (totalInChart === 0 && totalMcqAnswered > 0 && activityDates && activityDates.length > 0) {
    const activeDaysInChart = data.filter(item => activityDates.includes(item.date));
    if (activeDaysInChart.length > 0) {
      const portion = Math.ceil(totalMcqAnswered / activeDaysInChart.length);
      data.forEach(item => {
        if (activityDates.includes(item.date)) {
          item.mcqs = portion;
        }
      });
    } else {
      const todayStr = getLocalDateString();
      const todayItem = data.find(item => item.date === todayStr);
      if (todayItem) {
        todayItem.mcqs = totalMcqAnswered;
      }
    }
  }

  return data;
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'student' | null>(null);

  // Real-time Cloud Database sync state
  const [syncStatus, setSyncStatus] = useState<{ isOnline: boolean; isSyncing: boolean; message: string }>({
    isOnline: true,
    isSyncing: true,
    message: 'Connecting Firestore...'
  });

  // Offline persistence states
  const [subjects, setSubjects] = useState<Subject[]>(() => getStoredSubjects());
  const [chapters, setChapters] = useState<Chapter[]>(() => getStoredChapters());
  const [mcqs, setMcqs] = useState<MCQ[]>(() => getStoredMCQs());
  const [laqs, setLaqs] = useState<LAQ[]>(() => getStoredLAQs());
  const [doubts, setDoubts] = useState<DoubtItem[]>(() => getStoredDoubts());
  const [settings, setSettings] = useState<Settings>(() => getStoredSettings());
  const [stats, setStats] = useState<AppStats>(() => getStoredStats());

  // User Profile configuration states
  const [userName, setUserName] = useState<string>(() => getStoredUsername());
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(() => getStoredUsername());

  // Student analytics & User management state
  const [studentSessions, setStudentSessions] = useState<StudentSession[]>([]);
  const [bannedStudents, setBannedStudents] = useState<BannedStudent[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [banNotice, setBanNotice] = useState<string | null>(null);

  // Handwritten Test Series & Submissions state
  const [testPapers, setTestPapers] = useState<TestSeriesPaper[]>([]);
  const [submissions, setSubmissions] = useState<StudentTestSubmission[]>([]);

  // Notices & Student Notification Drawer state
  const [notices, setNotices] = useState<Notice[]>(() => getStoredNotices());
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>(() => getStoredReadNoticeIds());
  const [isNoticeDrawerOpen, setIsNoticeDrawerOpen] = useState(false);

  // Subscribe to Cloud Firestore real-time updates and seed initial dataset if needed
  useEffect(() => {
    seedInitialFirestoreDataIfNeeded();

    const unsubscribe = subscribeToRealtimeFirestore({
      onSubjectsChange: (newSubjects) => {
        if (newSubjects.length > 0) setSubjects(newSubjects);
      },
      onChaptersChange: (newChapters) => {
        if (newChapters.length > 0) setChapters(newChapters);
      },
      onMcqsChange: (newMcqs) => {
        if (newMcqs.length > 0) setMcqs(newMcqs);
      },
      onLaqsChange: (newLaqs) => {
        if (newLaqs.length > 0) setLaqs(newLaqs);
      },
      onSettingsChange: (newSettings) => {
        if (newSettings) setSettings(newSettings);
      },
      onSyncStatusChange: (status) => {
        setSyncStatus(status);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Realtime Notices Listener
  useEffect(() => {
    const unsubNotices = subscribeToNotices((items) => {
      setNotices(items);
      saveNotices(items);
    });

    return () => {
      unsubNotices();
    };
  }, []);

  const handleAddNotice = async (noticeData: Omit<Notice, 'id'>) => {
    return await addNoticeToFirestore(noticeData);
  };

  const handleUpdateNotice = async (id: string, updates: Partial<Notice>) => {
    await updateNoticeInFirestore(id, updates);
  };

  const handleDeleteNotice = async (id: string) => {
    await deleteNoticeFromFirestore(id);
  };

  const handleMarkNoticeAsRead = (id: string) => {
    const updated = markNoticeAsRead(id);
    setReadNoticeIds(updated);
  };

  const handleMarkAllNoticesAsRead = () => {
    const allActiveIds = notices.filter(n => !n.isExpired).map(n => n.id);
    saveReadNoticeIds(allActiveIds);
    setReadNoticeIds(allActiveIds);
  };


  // Live Student Tracker & Banned List Firestore Listeners
  useEffect(() => {
    const unsubSessions = subscribeToStudentSessions((sessions) => {
      setStudentSessions(sessions);
    });
    const unsubBanned = subscribeToBannedStudents((bannedList) => {
      setBannedStudents(bannedList);
    });

    return () => {
      unsubSessions();
      unsubBanned();
    };
  }, []);

  // Test Series & Submissions Realtime Listeners
  useEffect(() => {
    const unsubTestPapers = subscribeToTestPapers((papers) => {
      setTestPapers(papers);
    });
    const unsubSubmissions = subscribeToStudentSubmissions((subs) => {
      setSubmissions(subs);
    });

    return () => {
      unsubTestPapers();
      unsubSubmissions();
    };
  }, []);

  // Real-time Session Guard for logged-in students
  useEffect(() => {
    if (!isAuthenticated || userRole !== 'student' || !currentSessionId) return;

    // Check if student's device or name is on the banned list
    const myDeviceId = getOrCreateDeviceId();
    const isBannedByDeviceOrName = bannedStudents.some(
      (b) => (b.deviceId && b.deviceId === myDeviceId) || (b.name && b.name.toLowerCase() === userName.toLowerCase())
    );
    if (isBannedByDeviceOrName) {
      setIsAuthenticated(false);
      setUserRole(null);
      setCurrentSessionId(null);
      setBanNotice('Access Denied: Your device has been banned by the Admin.');
      return;
    }

    // Subscribe to current session document changes
    const unsubSessionDoc = subscribeToSingleSession(currentSessionId, (sessionDoc) => {
      if (!sessionDoc) return;
      if (sessionDoc.status === 'logged_out' || sessionDoc.banned) {
        setIsAuthenticated(false);
        setUserRole(null);
        setCurrentSessionId(null);
        if (sessionDoc.banned) {
          setBanNotice('Access Denied: Your device has been banned by the Admin.');
        } else {
          setBanNotice('Your session was force logged out by the Admin.');
        }
      }
    });

    return () => {
      unsubSessionDoc();
    };
  }, [isAuthenticated, userRole, currentSessionId, userName, bannedStudents]);

  // Sync student progress (stats & doubts) to student account vault
  useEffect(() => {
    if (isAuthenticated && userRole === 'student' && userName) {
      getStudentAccount(userName).then((acc) => {
        if (acc) {
          saveStudentAccount({
            ...acc,
            stats,
            doubts
          });
        }
      });
    }
  }, [stats, doubts, isAuthenticated, userRole, userName]);

  // Routing navigation states
  const [currentView, setCurrentView] = useState<AppView>('DASHBOARD');
  const [activeBatch, setActiveBatch] = useState<'QUIZ' | 'LAQ' | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);

  // Security guard: Ensure student role cannot access or remain on ADMIN view
  useEffect(() => {
    if (userRole === 'student' && currentView === 'ADMIN') {
      setCurrentView('DASHBOARD');
    }
  }, [userRole, currentView]);

  // Score stats state for final scorecard
  const [lastQuizResult, setLastQuizResult] = useState<{ correct: number; total: number } | null>(null);

  // Dynamic doubt handlers
  const handleSaveDoubtMCQ = (mcq: MCQ) => {
    const isExist = doubts.some((d) => d.id === mcq.id);
    if (isExist) return;

    const newDoubt: DoubtItem = {
      id: mcq.id,
      type: 'MCQ',
      subjectId: mcq.subjectId,
      chapterId: mcq.chapterId,
      question: mcq.question,
      options: mcq.options,
      correctAnswerIndex: mcq.correctAnswerIndex,
      sampleAnswer: mcq.explanation,
      savedAt: new Date().toISOString()
    };

    const updated = [newDoubt, ...doubts];
    setDoubts(updated);
    saveDoubts(updated);
  };

  const handleSaveDoubtLAQ = (laq: LAQ) => {
    const isExist = doubts.some((d) => d.id === laq.id);
    if (isExist) return;

    const newDoubt: DoubtItem = {
      id: laq.id,
      type: 'LAQ',
      subjectId: laq.subjectId,
      chapterId: laq.chapterId,
      question: laq.question,
      keyPoints: laq.keyPoints,
      sampleAnswer: laq.sampleAnswer,
      savedAt: new Date().toISOString()
    };

    const updated = [newDoubt, ...doubts];
    setDoubts(updated);
    saveDoubts(updated);
  };

  const handleRemoveDoubt = (questionId: string) => {
    const updated = doubts.filter((d) => d.id !== questionId);
    setDoubts(updated);
    saveDoubts(updated);
  };

  const handleUpdateDoubtNotes = (id: string, notes: string) => {
    const updated = doubts.map((d) => (d.id === id ? { ...d, notes } : d));
    setDoubts(updated);
    saveDoubts(updated);
  };

  const handleUpdateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    updateSettingsInFirestore(newSettings).catch(console.error);
  };

  const handleResetApp = () => {
    const defaults = clearAllAndReset();
    setSubjects(defaults.subjects);
    setChapters(defaults.chapters);
    setMcqs(defaults.mcqs);
    setLaqs(defaults.laqs);
    setDoubts(defaults.doubts);
    setSettings(defaults.settings);
    setStats(defaults.stats);
    setUserName(defaults.userName);
    setTempName(defaults.userName);
    setCurrentView('DASHBOARD');
    setSelectedSubject(null);
    setSelectedChapter(null);
  };

  const handleSaveUsername = (newName: string) => {
    const trimmed = newName.trim();
    if (trimmed) {
      setUserName(trimmed);
      saveUsername(trimmed);
    }
    setIsEditingName(false);
  };

  // Admin database additions (Real-time Cloud Persistence)
  const handleAddSubject = (newSub: Subject) => {
    const updated = [...subjects, newSub];
    setSubjects(updated);
    saveSubjects(updated);
    addSubjectToFirestore(newSub).catch(console.error);
  };

  const handleAddChapter = (newChap: Chapter) => {
    const updated = [...chapters, newChap];
    setChapters(updated);
    saveChapters(updated);
    addChapterToFirestore(newChap).catch(console.error);
  };

  const handleAddMCQ = (newMcq: MCQ) => {
    const updated = [...mcqs, newMcq];
    setMcqs(updated);
    saveMCQs(updated);
    addMCQToFirestore(newMcq).catch(console.error);
    
    // Auto-update general practice count trigger
    setStats(prev => {
      const upStats = { ...prev, mcqAnswered: prev.mcqAnswered + 1 };
      saveStats(upStats);
      return upStats;
    });
  };

  const handleAddLAQ = (newLaq: LAQ) => {
    const updated = [...laqs, newLaq];
    setLaqs(updated);
    saveLAQs(updated);
    addLAQToFirestore(newLaq).catch(console.error);
  };

  const handleRemoveMCQ = (id: string) => {
    const updated = mcqs.filter((m) => m.id !== id);
    setMcqs(updated);
    saveMCQs(updated);
    deleteMCQFromFirestore(id).catch(console.error);
  };

  const handleRemoveLAQ = (id: string) => {
    const updated = laqs.filter((l) => l.id !== id);
    setLaqs(updated);
    saveLAQs(updated);
    deleteLAQFromFirestore(id).catch(console.error);
  };

  const handleImportQuestions = (newMcqs: MCQ[], newLaqs: LAQ[]) => {
    // Merge MCQs
    const updatedMcqs = [...mcqs];
    newMcqs.forEach((m) => {
      const uid = `imported-mcq-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      updatedMcqs.push({ ...m, id: m.id || uid });
    });
    setMcqs(updatedMcqs);
    saveMCQs(updatedMcqs);
    if (newMcqs.length > 0) {
      bulkAddMCQsToFirestore(newMcqs).catch(console.error);
    }

    // Merge LAQs
    const updatedLaqs = [...laqs];
    newLaqs.forEach((l) => {
      const uid = `imported-laq-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      updatedLaqs.push({ ...l, id: l.id || uid });
    });
    setLaqs(updatedLaqs);
    saveLAQs(updatedLaqs);
    if (newLaqs.length > 0) {
      bulkAddLAQsToFirestore(newLaqs).catch(console.error);
    }
  };

  // Statistics callbacks from learning engines
  const handleQuizFinish = (result: { correct: number; total: number }) => {
    setLastQuizResult(result);
    setCurrentView('SCORE_CARD');

    setStats((prev) => {
      const todayStr = getLocalDateString();
      const activityDates = prev.activityDates ? [...prev.activityDates] : [];
      // Log an active study entry per MCQ answered to visualize precise practice volume
      for (let i = 0; i < result.total; i++) {
        activityDates.push(todayStr);
      }
      const updated = {
        ...prev,
        quizzesTaken: prev.quizzesTaken + 1,
        mcqAnswered: prev.mcqAnswered + result.total,
        mcqCorrect: prev.mcqCorrect + result.correct,
        activityDates
      };
      saveStats(updated);
      return updated;
    });
  };

  const handleIncrementLAQCount = () => {
    setStats((prev) => {
      const todayStr = getLocalDateString();
      const activityDates = prev.activityDates ? [...prev.activityDates] : [];
      if (!activityDates.includes(todayStr)) {
        activityDates.push(todayStr);
      }
      const updated = {
        ...prev,
        laqReviewed: prev.laqReviewed + 1,
        activityDates
      };
      saveStats(updated);
      return updated;
    });
  };

  const selectModule = (batch: 'QUIZ' | 'LAQ') => {
    setActiveBatch(batch);
    setCurrentView('SUBJECTS');
  };

  const handleSelectSubject = (sub: Subject) => {
    setSelectedSubject(sub);
    setCurrentView('CHAPTERS');
  };

  const handleSelectChapter = (chap: Chapter) => {
    setSelectedChapter(chap);
    if (activeBatch === 'QUIZ') {
      setCurrentView('QUIZ');
    } else {
      setCurrentView('LAQ');
    }
  };

  // Helper calculation for accuracy
  const overallAccuracy = stats.mcqAnswered > 0 
    ? Math.round((stats.mcqCorrect / stats.mcqAnswered) * 105 / 105 * (stats.mcqCorrect / stats.mcqAnswered) * 100) 
    : 0;

  const getSubjectName = (subId: string) => {
    return subjects.find((s) => s.id === subId)?.name || 'General';
  };

  // Calculate day-to-day study streaks
  const { streak, isActiveToday } = calculateStreak(stats.activityDates);

  if (!isAuthenticated) {
    return (
      <LoginGate 
        banNotice={banNotice}
        onSuccess={async (name, isAdmin, studentAccount) => {
          setBanNotice(null);
          if (isAdmin) {
            setIsAuthenticated(true);
            setUserRole('admin');
            handleSaveUsername(name);
          } else {
            if (studentAccount) {
              if (studentAccount.stats) {
                setStats(studentAccount.stats);
                saveStats(studentAccount.stats);
              }
              if (studentAccount.doubts) {
                setDoubts(studentAccount.doubts);
                saveDoubts(studentAccount.doubts);
              }
            }
            const devId = getOrCreateDeviceId();
            const devInfo = getDeviceSummary();
            const session = await registerStudentSessionInFirestore(
              name, 
              devId, 
              devInfo, 
              studentAccount?.passwordEncrypted
            );
            setCurrentSessionId(session.id);
            setIsAuthenticated(true);
            setUserRole('student');
            handleSaveUsername(name);
          }
        }} 
      />
    );
  }

  return (
    <div id="app-root" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-105 selection:text-blue-900">
      
      {/* PERSISTENT BENTO MASTER CONTAINER HEADER */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm/50">
        <div className="w-full max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          
          {/* Logo Brand Title */}
          <div 
            onClick={() => {
              setCurrentView('DASHBOARD');
              setSelectedSubject(null);
              setSelectedChapter(null);
            }}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl group-hover:scale-105 transition-transform">
              IQ
            </div>
            <div>
              <h1 className="font-bold text-lg sm:text-xl tracking-tight text-slate-800 uppercase leading-none font-display">
                IntellactIQ
              </h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mt-1">
                FASTRACK QUIZ BATCH • CLASS 10
              </p>
            </div>
          </div>

          {/* Quick Stats Pill & Profile Widgets */}
          <div className="flex items-center gap-3 sm:gap-4">
            
            {/* Daily Study Streak indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 rounded-lg border border-amber-200 shadow-sm animate-fade-in group relative cursor-help">
              <span className="text-sm">🔥</span>
              <span className="text-xs font-bold font-display uppercase tracking-wider">
                {streak} Day{streak !== 1 ? 's' : ''} Streak
              </span>
              <div 
                className={`w-1.5 h-1.5 rounded-full ${isActiveToday ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} 
                title={isActiveToday ? "Completed today's study" : "No study logged today yet"}
              />
              
              {/* Tooltip on Hover to show how it works / simulate activity */}
              <div className="absolute right-0 top-full mt-2 w-56 p-3 bg-white rounded-xl shadow-lg border border-slate-200 text-slate-700 text-xs hidden group-hover:block z-50 normal-case font-normal">
                <p className="font-bold mb-1 text-slate-800">Study Streak Tracker</p>
                <p className="mb-2 text-[11px] leading-relaxed text-slate-500">
                  Take dynamic quizzes or review lesson answers to automatically grow your consecutive day streak!
                </p>
                <div className="border-t border-slate-100 pt-2 flex flex-col gap-1.5">
                  <span className="text-[10px] text-slate-400 font-bold block">Status: {isActiveToday ? "✓ Active today" : "✗ Not active today"}</span>
                  <div className="flex gap-1 mt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const todayStr = getLocalDateString();
                        setStats(prev => {
                          const activityDates = prev.activityDates ? [...prev.activityDates] : [];
                          if (!activityDates.includes(todayStr)) {
                            activityDates.push(todayStr);
                          }
                          const up = { ...prev, activityDates };
                          saveStats(up);
                          return up;
                        });
                      }}
                      className="flex-1 py-1 px-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[9px] transition text-center cursor-pointer font-bold uppercase tracking-wider"
                    >
                      Log Today
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Add yesterday
                        const yesterday = new Date();
                        yesterday.setDate(yesterday.getDate() - 1);
                        const yesterdayStr = getLocalDateString(yesterday);
                        setStats(prev => {
                          const activityDates = prev.activityDates ? [...prev.activityDates] : [];
                          if (!activityDates.includes(yesterdayStr)) {
                            activityDates.push(yesterdayStr);
                          }
                          const up = { ...prev, activityDates };
                          saveStats(up);
                          return up;
                        });
                      }}
                      className="flex-1 py-1 px-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded text-[9px] transition text-center cursor-pointer font-bold uppercase tracking-wider"
                    >
                      Log Yesterday
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Notification Bell Button with Active Unread Counter Badge */}
            <button
              onClick={() => setIsNoticeDrawerOpen(true)}
              className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer flex items-center justify-center border border-slate-200 shrink-0"
              title="Announcements & Student Notices"
            >
              <Icon name="Bell" size={18} className="text-slate-700" />
              {notices.filter(n => !n.isExpired && !readNoticeIds.includes(n.id)).length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white font-bold text-[10px] rounded-full flex items-center justify-center border-2 border-white font-mono shadow-xs animate-bounce">
                  {notices.filter(n => !n.isExpired && !readNoticeIds.includes(n.id)).length}
                </span>
              )}
            </button>

            {/* Realtime Database Sync Badge */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200/80 shadow-2xs font-mono">
              <div className={`w-2 h-2 rounded-full ${syncStatus.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                <Icon name="Database" size={12} className="text-emerald-600" />
                <span>{syncStatus.message}</span>
              </span>
            </div>

            {/* Portal Role Indicator & Logout Button */}
            <div className="flex items-center gap-2">
              {userRole === 'admin' ? (
                <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg text-[11px] font-extrabold border border-amber-300 uppercase tracking-wider flex items-center gap-1">
                  <Icon name="Shield" size={12} className="text-amber-700" />
                  <span>Admin Portal</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-blue-100 text-blue-900 rounded-lg text-[11px] font-extrabold border border-blue-300 uppercase tracking-wider flex items-center gap-1">
                  <Icon name="GraduationCap" size={12} className="text-blue-700" />
                  <span>Student Portal</span>
                </span>
              )}

              <button
                onClick={() => {
                  setIsAuthenticated(false);
                  setUserRole(null);
                  if (currentView === 'ADMIN') setCurrentView('DASHBOARD');
                }}
                className="text-[10px] font-bold px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border border-slate-200 transition cursor-pointer font-mono flex items-center gap-1"
                title="Logout and return to Login Portal Gate"
              >
                <Icon name="LogOut" size={12} />
                <span>Logout</span>
              </button>
            </div>

            {/* User Profile name widget with Inline editing capability */}
            <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
              {isEditingName ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    maxLength={16}
                    className="w-24 px-2 py-0.5 text-xs border border-blue-400 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium font-sans h-7"
                    placeholder="Name"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveUsername(tempName);
                      if (e.key === 'Escape') setIsEditingName(false);
                    }}
                  />
                  <button
                    onClick={() => handleSaveUsername(tempName)}
                    className="h-7 w-7 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-bold flex items-center justify-center transition cursor-pointer"
                    title="Save"
                  >
                    ✓
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => {
                    setTempName(userName);
                    setIsEditingName(true);
                  }}
                  className="flex items-center gap-2 cursor-pointer group hover:opacity-90 select-none"
                  title="Click to edit name"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm group-hover:ring-2 group-hover:ring-blue-400 transition-all">
                    {userName ? userName.charAt(0) : 'A'}
                  </div>
                  <div className="hidden sm:flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-800 leading-none group-hover:text-blue-600 transition-colors">
                      {userName}
                    </span>
                    <span className="text-[9px] text-slate-405 font-bold uppercase tracking-widest mt-0.5">
                      {userRole === 'admin' ? 'Admin' : 'Student'}
                    </span>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      </header>

      {/* DYNAMIC VIEW ROUTER PORTAL */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          
          {/* VIEW: DASHBOARD / HOME */}
          {currentView === 'DASHBOARD' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              
              {/* PRIMARY BENTO GRID STRUCTURE */}
              <div className="grid grid-cols-12 gap-4">
                
                {/* CELL 1: ADJUSTABLE TIMER PREVIEW (col-span-12 md:col-span-4 lg:col-span-3) */}
                <div id="bento-timer-card" className="col-span-12 md:col-span-4 lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between min-h-[240px] bento-hover">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-display">Adjustable Timer</span>
                    <button
                      onClick={() => handleUpdateSettings({ ...settings, isTimerEnabled: !settings.isTimerEnabled })}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                        settings.isTimerEnabled
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {settings.isTimerEnabled ? '• ACTIVE' : '• PAUSED'}
                    </button>
                  </div>
                  
                  <div className="text-center my-2">
                    <div className="text-5.5xl font-black text-blue-600 tabular-nums font-mono tracking-tight leading-none animate-fade-in">
                      {settings.isTimerEnabled 
                        ? `${Math.floor(settings.timerDuration / 60).toString().padStart(2, '0')}:${(settings.timerDuration % 60).toString().padStart(2, '0')}` 
                        : 'PAUSED'
                      }
                    </div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block mt-1">
                      {settings.isTimerEnabled ? `${settings.timerDuration}s Countdown Clock` : 'Timer Disabled'}
                    </span>
                  </div>

                  <div className="w-full space-y-2.5">
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full transition-all duration-350" 
                        style={{ width: settings.isTimerEnabled ? `${Math.min(100, (settings.timerDuration / 120) * 100)}%` : '0%' }}
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono text-center">Quick Set Presets:</span>
                      <div className="grid grid-cols-4 gap-1">
                        {[5, 10, 15, 30, 45, 60, 90, 120].map((presetSecs) => (
                          <button
                            key={presetSecs}
                            onClick={() => handleUpdateSettings({ ...settings, timerDuration: presetSecs, isTimerEnabled: true })}
                            className={`py-1 text-[10px] font-mono font-bold rounded-md border text-center transition cursor-pointer ${
                              settings.isTimerEnabled && settings.timerDuration === presetSecs
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm font-black'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {presetSecs}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* CELL 2: PROMO HIGHLIGHT BANNER (col-span-12 md:col-span-8 lg:col-span-6) */}
                <div id="bento-banner-card" className="col-span-12 md:col-span-8 lg:col-span-6 bg-blue-600 rounded-2xl p-6 sm:p-7 shadow-sm text-white relative overflow-hidden flex flex-col justify-between min-h-[200px] bento-hover bg-gradient-to-br from-blue-600 to-indigo-700">
                  <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-15 pointer-events-none hidden md:block">
                    <div className="w-full h-full border-l-2 border-dashed border-white/20 rotate-12 scale-150 transform translate-x-20 translate-y-10" />
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 border border-white/15 rounded-full text-[10px] font-bold text-white uppercase tracking-wider">
                      <Icon name="Sparkles" size={10} className="text-amber-300 animate-pulse" />
                      <span>Madhyamik Exam Suggestion Companion</span>
                    </div>
                    <h2 className="text-2xl sm:text-3.5xl font-black tracking-tight leading-tight mt-3 font-display">
                      Hello, {userName}! 👋
                    </h2>
                  </div>
                  
                  <p className="text-white/90 text-xs sm:text-sm font-sans mt-3 font-medium leading-relaxed max-w-lg">
                    Master Class 10 concepts through quick active recall MCQ quizzes and long structures. No student login required—fully offline-first database.
                  </p>
                </div>

                {/* CELL 3: DYNAMIC DOUBTS LIST (col-span-12 lg:col-span-3) */}
                <div id="bento-doubts-card" className="col-span-12 lg:col-span-3 bg-slate-800 rounded-2xl p-5 shadow-sm text-white flex flex-col justify-between min-h-[200px] bento-hover">
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-display">My Doubts list</h3>
                      <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">REMAINING: {doubts.length}</span>
                    </div>

                    <div className="space-y-2 max-h-[105px] overflow-y-auto pr-1">
                      {doubts.slice(0, 2).map((item) => (
                        <div key={item.id} className="p-2.5 bg-slate-700/50 rounded-lg border border-slate-700 text-left">
                          <p className="text-[9px] font-semibold text-slate-300 mb-0.5">{getSubjectName(item.subjectId).split(' (')[0]} • Chapter</p>
                          <p className="text-xs font-medium text-slate-100 truncate">{item.question}</p>
                        </div>
                      ))}
                      {doubts.length === 0 && (
                        <div className="py-6 text-center text-xs text-slate-500 italic font-sans font-medium">
                          No doubted items currently.
                        </div>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={() => setCurrentView('DOUBTS')} 
                    className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold text-xs text-center transition tracking-widest uppercase cursor-pointer"
                  >
                    View All Doubts
                  </button>
                </div>

              </div>

              {/* TWO CORE LEARNING BATCHES - BENTO LAYOUT */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* BENTO BATCH CARD 1: FASTRACK QUIZ BATCH */}
                <div 
                  onClick={() => selectModule('QUIZ')}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 hover:border-blue-500 hover:shadow-md cursor-pointer group transition duration-300 flex flex-col justify-between min-h-[180px] bento-hover"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shadow-inner">
                      <Icon name="Zap" size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-850 font-display">Fastrack Quiz Batch</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-semibold font-mono">
                        MCQ Practice • Speed Recalls
                      </p>
                      <p className="text-xs text-slate-500 mt-2.5 leading-relaxed font-sans font-medium">
                        Practice multiple-choice questions in Bengali. Standard adjustable timer with immediate review popups and explanation notes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-5 text-xs font-bold text-blue-600 group-hover:translate-x-1.5 transition-transform font-mono">
                    <span>CHOOSE SUBJECT & BEGIN</span>
                    <Icon name="ChevronRight" size={14} />
                  </div>
                </div>

                {/* BENTO BATCH CARD 2: FASTRACK LAQ BATCH */}
                <div 
                  onClick={() => selectModule('LAQ')}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 hover:border-blue-500 hover:shadow-md cursor-pointer group transition duration-300 flex flex-col justify-between min-h-[180px] bento-hover"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
                      <Icon name="FileText" size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-850 font-display">Fastrack LAQ Batch</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-semibold font-mono">
                        Descriptive Revision • Model Answers
                      </p>
                      <p className="text-xs text-slate-500 mt-2.5 leading-relaxed font-sans font-medium">
                        Master descriptive questions with pointwise memory structures and fully articulated topper answer structures.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-5 text-xs font-bold text-blue-600 group-hover:translate-x-1.5 transition-transform font-mono">
                    <span>EXPLORE KEY REVISION PAPERS</span>
                    <Icon name="ChevronRight" size={14} />
                  </div>
                </div>

              </div>

              {/* QUICK SUBJECTS GRID INDEX SHORTCUT */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider font-display">Class 10 Core Syllabus</h3>
                  <span className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-widest">
                    {subjects.length} Core Topics Loaded Current
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {subjects.map((sub) => {
                    const subChaptersCount = chapters.filter(c => c.subjectId === sub.id).length;
                    return (
                      <div
                        key={sub.id}
                        onClick={() => {
                          setActiveBatch('QUIZ'); // default batch choice to quickstart
                          handleSelectSubject(sub);
                        }}
                        className="bg-slate-50 hover:bg-slate-100/50 border border-slate-200 rounded-xl p-3.5 cursor-pointer hover:border-blue-500 transition-colors group flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition shadow-inner shrink-0">
                          <Icon name={sub.icon} size={16} />
                        </div>
                        <div className="overflow-hidden">
                          <h4 className="font-bold text-slate-800 text-xs truncate group-hover:text-blue-600 transition leading-snug">
                            {sub.name.split(' (')[0]}
                          </h4>
                          <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider font-mono">
                            {subChaptersCount} chapters
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </motion.div>
          )}

          {/* VIEW: SUBJECT SELECTION VIEW */}
          {currentView === 'SUBJECTS' && (
            <motion.div
              key="subjects_view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              {/* Back selector breadcrumb line */}
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                <span className="hover:text-slate-600 cursor-pointer" onClick={() => setCurrentView('DASHBOARD')}>Home</span>
                <Icon name="ChevronRight" size={10} />
                <span className="text-slate-800">Select Subject</span>
              </div>

              <div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2 font-display">
                  <Icon name={activeBatch === 'QUIZ' ? 'Zap' : 'FileText'} className="text-blue-600" size={24} />
                  <span>Choose Madhyamik Subject Category</span>
                </h1>
                <p className="text-xs text-slate-450 mt-1">
                  Active Batch: <strong className="text-blue-600 font-bold uppercase">{activeBatch === 'QUIZ' ? 'Speed MCQ Quiz' : 'Descriptive LAQ Studio'}</strong>
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {subjects.map((sub) => {
                  const subChapters = chapters.filter(c => c.subjectId === sub.id);
                  const subMCQs = mcqs.filter(q => q.subjectId === sub.id).length;
                  const subLAQs = laqs.filter(l => l.subjectId === sub.id).length;

                  return (
                    <div
                      key={sub.id}
                      onClick={() => handleSelectSubject(sub)}
                      className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-500 hover:shadow-md transition cursor-pointer flex flex-col justify-between group bento-hover"
                    >
                      <div className="space-y-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition shadow-inner">
                          <Icon name={sub.icon} size={22} />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg text-slate-800 leading-tight font-display">
                            {sub.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1.5 font-medium leading-normal h-8 line-clamp-2">
                            {sub.description}
                          </p>
                        </div>
                      </div>

                      {/* Counts stats indicators at base */}
                      <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                        <span>{subChapters.length} Chapters</span>
                        <span>•</span>
                        <span>{activeBatch === 'QUIZ' ? `${subMCQs} Practice MCQs` : `${subLAQs} Long Papers`}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* VIEW: CHAPTER SELECTION VIEW */}
          {currentView === 'CHAPTERS' && selectedSubject && (
            <motion.div
              key="chapters_view"
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 15 }}
              className="space-y-6"
            >
              {/* Breadcrumbs line */}
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                <span className="hover:text-slate-600 cursor-pointer" onClick={() => setCurrentView('DASHBOARD')}>Home</span>
                <Icon name="ChevronRight" size={10} />
                <span className="hover:text-slate-600 cursor-pointer" onClick={() => setCurrentView('SUBJECTS')}>Subjects</span>
                <Icon name="ChevronRight" size={10} />
                <span className="text-slate-800">{selectedSubject.name.split(' (')[0]}</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 font-mono">Syllabus Index</span>
                  <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none mt-1 font-display">
                    {selectedSubject.name} Chapters
                  </h1>
                </div>

                {/* Batch Mode toggle shortcut button */}
                <button
                  onClick={() => {
                    setActiveBatch(activeBatch === 'QUIZ' ? 'LAQ' : 'QUIZ');
                  }}
                  className="self-start sm:self-auto px-4 py-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 transition text-xs font-bold text-slate-600 flex items-center gap-2 cursor-pointer shadow-sm font-mono"
                >
                  <Icon name={activeBatch === 'QUIZ' ? 'FileText' : 'Zap'} size={14} />
                  <span>Switch to {activeBatch === 'QUIZ' ? 'Fastrack LAQ Batch' : 'Fastrack Quiz Batch'}</span>
                </button>
              </div>

              {/* List Chapters Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {chapters
                  .filter((chap) => chap.subjectId === selectedSubject.id)
                  .map((chap) => {
                    const chapMCQs = mcqs.filter((q) => q.chapterId === chap.id).length;
                    const chapLAQs = laqs.filter((l) => l.chapterId === chap.id).length;
                    
                    return (
                      <div
                        key={chap.id}
                        onClick={() => handleSelectChapter(chap)}
                        className="bg-white border border-slate-200 hover:border-blue-500 rounded-2xl p-5 hover:shadow-md cursor-pointer transition flex flex-col justify-between bento-hover"
                      >
                        <div>
                          <h3 className="font-bold text-base text-slate-800 leading-normal font-sans">
                            {chap.title}
                          </h3>
                          <p className="text-xs text-slate-400 mt-2 leading-relaxed font-sans">
                            {chap.description}
                          </p>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-3.5 flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-400 font-mono tracking-wider uppercase">
                            {activeBatch === 'QUIZ' ? `${chapMCQs} Questions` : `${chapLAQs} Long Answers`}
                          </span>

                          <span className="text-blue-600 flex items-center gap-0.5 group font-mono">
                            <span>{activeBatch === 'QUIZ' ? 'START SPEED QUIZ' : 'REVIEW KEY POINTS'}</span>
                            <Icon name="ChevronRight" size={12} />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                {chapters.filter((chap) => chap.subjectId === selectedSubject.id).length === 0 && (
                  <div className="col-span-full bg-white rounded-2xl p-12 text-center border">
                    <p className="text-slate-400 text-sm">No chapters found for this subject. Try adding chapters in the Admin Panel.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* VIEW: SPEED MCQS QUIZ GAME */}
          {currentView === 'QUIZ' && selectedChapter && (
            <motion.div
              key="quiz_engine_view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <QuizEngine
                chapterId={selectedChapter.id}
                chapterTitle={selectedChapter.title}
                mcqs={mcqs}
                timerDuration={settings.timerDuration}
                isTimerEnabled={settings.isTimerEnabled}
                doubts={doubts}
                onSaveDoubt={handleSaveDoubtMCQ}
                onRemoveDoubt={handleRemoveDoubt}
                onQuizFinish={handleQuizFinish}
                onBack={() => setCurrentView('CHAPTERS')}
              />
            </motion.div>
          )}

          {/* VIEW: STUDY LAQ BATCH SCREEN */}
          {currentView === 'LAQ' && selectedChapter && (
            <motion.div
              key="laq_engine_view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <LAQEngine
                chapterId={selectedChapter.id}
                chapterTitle={selectedChapter.title}
                laqs={laqs}
                doubts={doubts}
                onSaveDoubt={handleSaveDoubtLAQ}
                onRemoveDoubt={handleRemoveDoubt}
                onIncrementLaqCount={handleIncrementLAQCount}
                onBack={() => setCurrentView('CHAPTERS')}
              />
            </motion.div>
          )}

          {/* VIEW: SCORE CARD ASSESSMENT */}
          {currentView === 'SCORE_CARD' && lastQuizResult && (
            <motion.div
              key="score_card_view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center space-y-6">
                
                {/* Score graphics circles */}
                <div className="p-4 bg-blue-50/50 rounded-full w-24 h-24 mx-auto flex items-center justify-center border-2 border-blue-100">
                  <Icon name="Award" className="text-blue-600 shrink-0" size={42} />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 font-mono">Test Completed</span>
                  <h2 className="text-2xl font-black text-slate-800 font-display">Quiz Assessment Result</h2>
                  <p className="text-xs text-slate-400 font-sans font-medium">
                    {selectedChapter?.title}
                  </p>
                </div>

                {/* Score Tally Board */}
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl grid grid-cols-2 gap-4">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide font-mono">Points Scored</span>
                    <span className="block text-2xl font-black text-slate-800 font-mono mt-1">
                      {lastQuizResult.correct} / {lastQuizResult.total}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide font-mono">Accuracy Tally</span>
                    <span className="block text-2xl font-black text-emerald-600 font-mono mt-1">
                      {lastQuizResult.total > 0 ? Math.round((lastQuizResult.correct / lastQuizResult.total) * 100) : 0}%
                    </span>
                  </div>
                </div>

                {/* Custom Motivational Message based on accuracy levels */}
                <div className="p-4 rounded-xl text-xs font-sans font-semibold leading-relaxed bg-blue-50/50 text-blue-900 border border-blue-105/30">
                  {lastQuizResult.correct === lastQuizResult.total ? (
                    <span>🎉 Perfect Score! Excellent preparation. You have flawless mastery over this chapter. Ready for Madhyamik!</span>
                  ) : lastQuizResult.correct >= (lastQuizResult.total * 0.7) ? (
                    <span>👍 Good job! Very strong accuracy. Revise the saved doubts to target a complete 100% score card next study loop.</span>
                  ) : (
                    <span>📚 Need more practice! Don't fret—Class 10 concepts take repetition. Re-read the key study points and try again.</span>
                  )}
                </div>

                {/* Action button choices */}
                <div className="space-y-2 pt-4">
                  <button
                    onClick={() => {
                      if (selectedChapter) {
                        setCurrentView('QUIZ');
                      }
                    }}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition cursor-pointer shadow shadow-blue-100/30 font-mono tracking-wider"
                  >
                    RETRY PRACTICE TEST
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('DOUBTS');
                    }}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-sm rounded-xl transition cursor-pointer font-mono tracking-wider"
                  >
                    INSPECT "MY DOUBTS"
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('CHAPTERS');
                    }}
                    className="w-full py-2.5 text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer underline decoration-dotted"
                  >
                    Select another Chapter of {selectedSubject?.name.split(' (')[0]}
                  </button>
                </div>

              </div>
            </motion.div>
          )}

          {/* VIEW: HANDWRITTEN TEST SERIES HUB */}
          {currentView === 'TEST_SERIES' && (
            <motion.div
              key="test_series"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <StudentTestSeriesView
                studentName={userName}
                studentDeviceId={getOrCreateDeviceId()}
                studentSessionId={currentSessionId || undefined}
                subjects={subjects}
                testPapers={testPapers}
                submissions={submissions}
                onSubmitAnswerSheet={async (submissionData) => {
                  const id = await addStudentTestSubmissionToFirestore(submissionData);
                  setSubmissions(prev => {
                    const newSub: StudentTestSubmission = { id, ...submissionData };
                    return [newSub, ...prev.filter(s => s.id !== id)];
                  });
                }}
              />
            </motion.div>
          )}

          {/* VIEW: MY DOUBTS LIST REVIEW */}
          {currentView === 'DOUBTS' && (
            <motion.div
              key="doubts"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DoubtPanel
                doubts={doubts}
                subjects={subjects}
                onRemoveDoubt={handleRemoveDoubt}
                onUpdateNotes={handleUpdateDoubtNotes}
              />
            </motion.div>
          )}

          {/* VIEW: SETTINGS PREFERENCES */}
          {currentView === 'SETTINGS' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SettingsPanel
                settings={settings}
                stats={stats}
                totalDoubts={doubts.length}
                onUpdateSettings={handleUpdateSettings}
                onResetApp={handleResetApp}
                subjects={subjects}
                chapters={chapters}
                onImportQuestions={handleImportQuestions}
                userRole={userRole || 'admin'}
              />
            </motion.div>
          )}

          {/* VIEW: ADMINISTRATOR BACKEND PANEL */}
          {currentView === 'ADMIN' && userRole === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AdminPanel
                subjects={subjects}
                chapters={chapters}
                mcqs={mcqs}
                laqs={laqs}
                onAddSubject={handleAddSubject}
                onAddChapter={handleAddChapter}
                onAddMCQ={handleAddMCQ}
                onAddLAQ={handleAddLAQ}
                onRemoveMCQ={handleRemoveMCQ}
                onRemoveLAQ={handleRemoveLAQ}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onImportQuestions={handleImportQuestions}
                onResetApp={handleResetApp}
                studentSessions={studentSessions}
                bannedStudents={bannedStudents}
                onForceLogout={(sessionId) => {
                  forceLogoutStudentInFirestore(sessionId).catch(console.error);
                }}
                onBanStudent={(studentName, deviceId, sessionId, deviceInfo) => {
                  banStudentInFirestore(studentName, deviceId, sessionId, deviceInfo).catch(console.error);
                }}
                onUnbanStudent={(studentName, deviceId) => {
                  unbanStudentInFirestore(studentName, deviceId).catch(console.error);
                }}
                testPapers={testPapers}
                submissions={submissions}
                onAddTestPaper={addTestPaperToFirestore}
                onUpdateTestPaper={updateTestPaperInFirestore}
                onDeleteTestPaper={deleteTestPaperFromFirestore}
                onUpdateSubmission={async (id, updates) => {
                  await updateStudentTestSubmissionInFirestore(id, updates);
                  setSubmissions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
                }}
                onDeleteSubmission={async (id) => {
                  await deleteStudentTestSubmissionFromFirestore(id);
                  setSubmissions(prev => prev.filter(s => s.id !== id));
                }}
                notices={notices}
                onAddNotice={handleAddNotice}
                onUpdateNotice={handleUpdateNotice}
                onDeleteNotice={handleDeleteNotice}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* MOBILE + DESKTOP BOTTOM RESPONSIVE TAB BAR */}
      <footer className="sticky bottom-0 z-50 bg-white border-t border-slate-100 shadow-md">
        <div className="w-full max-w-lg mx-auto px-6 h-16 flex items-center justify-between">
          
          {/* Tab 1: Home */}
          <button
            onClick={() => {
              setCurrentView('DASHBOARD');
              setSelectedSubject(null);
              setSelectedChapter(null);
            }}
            className={`flex flex-col items-center justify-center gap-1.5 transition select-none flex-1 font-bold text-[10px] cursor-pointer ${
              currentView === 'DASHBOARD' || currentView === 'SUBJECTS' || currentView === 'CHAPTERS' || currentView === 'QUIZ' || currentView === 'LAQ' || currentView === 'SCORE_CARD'
                ? 'text-indigo-600'
                : 'text-slate-400 hover:text-slate-550'
            }`}
          >
            <Icon name="Home" size={18} />
            <span>Dashboard</span>
          </button>

          {/* Tab 2: Test Series */}
          <button
            onClick={() => {
              setCurrentView('TEST_SERIES');
            }}
            className={`flex flex-col items-center justify-center gap-1.5 transition select-none flex-1 font-bold text-[10px] cursor-pointer relative ${
              currentView === 'TEST_SERIES' ? 'text-rose-600' : 'text-slate-400 hover:text-slate-550'
            }`}
          >
            <Icon name="BookOpen" size={18} />
            <span>Test Series</span>
            {submissions.filter(s => (s.studentName.trim().toLowerCase() === userName.trim().toLowerCase() || s.studentDeviceId === getOrCreateDeviceId()) && s.isResultPublished).length > 0 && (
              <span className="absolute top-0 right-1/4 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
            )}
          </button>

          {/* Tab 3: Doubts */}
          <button
            onClick={() => {
              setCurrentView('DOUBTS');
            }}
            className={`flex flex-col items-center justify-center gap-1.5 transition select-none flex-1 font-bold text-[10px] cursor-pointer relative ${
              currentView === 'DOUBTS' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-550'
            }`}
          >
            <Icon name="Bookmark" size={18} />
            <span>Doubts</span>
            {doubts.length > 0 && (
              <span className="absolute top-0 right-1/4 w-4 h-4 bg-rose-500 rounded-full text-[9px] font-black text-white flex items-center justify-center border-2 border-white leading-none scale-90">
                {doubts.length}
              </span>
            )}
          </button>

          {/* Tab 3: Admin Console (Accessible for Admin Portal) */}
          {userRole === 'admin' && (
            <button
              onClick={() => {
                setCurrentView('ADMIN');
              }}
              className={`flex flex-col items-center justify-center gap-1.5 transition select-none flex-1 font-bold text-[10px] cursor-pointer ${
                currentView === 'ADMIN' ? 'text-amber-600 font-extrabold' : 'text-slate-400 hover:text-slate-550'
              }`}
            >
              <Icon name="PlusCircle" size={18} />
              <span>Admin Console</span>
            </button>
          )}

          {/* Tab 4: Settings */}
          <button
            onClick={() => {
              setCurrentView('SETTINGS');
            }}
            className={`flex flex-col items-center justify-center gap-1.5 transition select-none flex-1 font-bold text-[10px] cursor-pointer ${
              currentView === 'SETTINGS' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-550'
            }`}
          >
            <Icon name="Settings" size={18} />
            <span>Settings</span>
          </button>

        </div>
      </footer>

      {/* Student Notification Drawer Modal */}
      <NotificationDrawer
        isOpen={isNoticeDrawerOpen}
        onClose={() => setIsNoticeDrawerOpen(false)}
        notices={notices}
        readNoticeIds={readNoticeIds}
        onMarkAsRead={handleMarkNoticeAsRead}
        onMarkAllAsRead={handleMarkAllNoticesAsRead}
      />

    </div>
  );
}
