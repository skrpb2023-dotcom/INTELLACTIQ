import { useState, FormEvent, useRef, ChangeEvent, useEffect } from 'react';
import { Subject, Chapter, MCQ, LAQ, StudentSession, BannedStudent, TestSeriesPaper, StudentTestSubmission, Notice } from '../types';
import { compressDataUrl } from '../utils/imageCompressor';
import { Icon } from './Icons';
import { motion, AnimatePresence } from 'motion/react';
import { InteractiveCanvasEditor } from './InteractiveCanvasEditor';
import { subscribeToStudentAccounts, decryptStudentPassword, StudentAccount } from '../utils/studentAuth';

interface AdminPanelProps {
  subjects: Subject[];
  chapters: Chapter[];
  mcqs: MCQ[];
  laqs: LAQ[];
  onAddSubject: (subject: Subject) => void;
  onAddChapter: (chapter: Chapter) => void;
  onAddMCQ: (mcq: MCQ) => void;
  onAddLAQ: (laq: LAQ) => void;
  onRemoveMCQ: (id: string) => void;
  onRemoveLAQ: (id: string) => void;
  settings?: any;
  onUpdateSettings?: (settings: any) => void;
  onImportQuestions?: (mcqs: MCQ[], laqs: LAQ[]) => void;
  onResetApp?: () => void;
  studentSessions?: StudentSession[];
  bannedStudents?: BannedStudent[];
  onForceLogout?: (sessionId: string) => void;
  onBanStudent?: (studentName: string, deviceId?: string, sessionId?: string, deviceInfo?: string) => void;
  onUnbanStudent?: (studentName: string, deviceId?: string) => void;
  testPapers?: TestSeriesPaper[];
  submissions?: StudentTestSubmission[];
  onAddTestPaper?: (paper: Omit<TestSeriesPaper, 'id'>) => Promise<string>;
  onUpdateTestPaper?: (id: string, updates: Partial<TestSeriesPaper>) => Promise<void>;
  onDeleteTestPaper?: (id: string) => Promise<void>;
  onUpdateSubmission?: (id: string, updates: Partial<StudentTestSubmission>) => Promise<void>;
  onDeleteSubmission?: (id: string) => Promise<void>;
  notices?: Notice[];
  onAddNotice?: (notice: Omit<Notice, 'id'>) => Promise<string>;
  onUpdateNotice?: (id: string, updates: Partial<Notice>) => Promise<void>;
  onDeleteNotice?: (id: string) => Promise<void>;
}

export function AdminPanel({
  subjects,
  chapters,
  mcqs,
  laqs,
  onAddSubject,
  onAddChapter,
  onAddMCQ,
  onAddLAQ,
  onRemoveMCQ,
  onRemoveLAQ,
  settings,
  onUpdateSettings,
  onImportQuestions,
  onResetApp,
  studentSessions = [],
  bannedStudents = [],
  onForceLogout,
  onBanStudent,
  onUnbanStudent,
  testPapers = [],
  submissions = [],
  onAddTestPaper,
  onUpdateTestPaper,
  onDeleteTestPaper,
  onUpdateSubmission,
  onDeleteSubmission,
  notices = [],
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'CONSOLE' | 'TEST_SERIES' | 'NOTICES' | 'STUDENT_TRACKER' | 'TEXT_DISTRIBUTOR' | 'ADD_QUESTION' | 'ADD_STRUCTURE'>('CONSOLE');


  const [addType, setAddType] = useState<'MCQ' | 'LAQ'>('MCQ');
  const [searchStudent, setSearchStudent] = useState('');

  // Student accounts & password vault state
  const [studentAccountsMap, setStudentAccountsMap] = useState<Record<string, StudentAccount>>({});
  const [visiblePasswordIds, setVisiblePasswordIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsub = subscribeToStudentAccounts((accounts) => {
      setStudentAccountsMap(accounts);
    });
    return () => unsub();
  }, []);

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswordIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Security Gate session states
  const [sessionPassword, setSessionPassword] = useState('');
  const [sessionError, setSessionError] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(true);

  // Text Distributor pipeline states
  const [distributeText, setDistributeText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [distributeError, setDistributeError] = useState<string | null>(null);
  const [distributeProgress, setDistributeProgress] = useState('');
  const [extractedMcqs, setExtractedMcqs] = useState<MCQ[]>([]);
  const [extractedLaqs, setExtractedLaqs] = useState<LAQ[]>([]);
  const [distributorMode, setDistributorMode] = useState<'FILE' | 'TEXT'>('FILE');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Question Generator states
  const [aiGenSubTab, setAiGenSubTab] = useState<'GENERATOR' | 'FILE_PARSER'>('GENERATOR');
  const [genExamYear, setGenExamYear] = useState('Madhyamik 2027');
  const [genSubjectId, setGenSubjectId] = useState(subjects[0]?.id || 'phys');
  const [genChapterId, setGenChapterId] = useState('');
  const [genQuestionType, setGenQuestionType] = useState<'SAQ' | 'LAQ'>('SAQ');
  const [genNumQuestions, setGenNumQuestions] = useState(5);
  const [genMarksWeightage, setGenMarksWeightage] = useState('1-2 Marks');
  const [genBatchType, setGenBatchType] = useState<'Fasttrack SAQ Batch' | 'Fasttrack LAQ Batch'>('Fasttrack SAQ Batch');
  const [genSources, setGenSources] = useState<string[]>([
    "Previous Years' Board Questions (PYQs 2015-2025)",
    "ABTA & WBHA Test Papers",
    "Top Question Banks & Practice Sets"
  ]);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGenError, setAiGenError] = useState<string | null>(null);
  const [aiGenProgress, setAiGenProgress] = useState('');
  const [generatedMcqs, setGeneratedMcqs] = useState<any[]>([]);
  const [generatedLaqs, setGeneratedLaqs] = useState<any[]>([]);

  // Dynamic success state
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form states - Subject
  const [subName, setSubName] = useState('');
  const [subIcon, setSubIcon] = useState('Compass');
  const [subDesc, setSubDesc] = useState('');

  // Form states - Chapter
  const [chapSubId, setChapSubId] = useState(subjects[0]?.id || '');
  const [chapTitle, setChapTitle] = useState('');
  const [chapDesc, setChapDesc] = useState('');

  // Form states - MCQ & LAQ Questions
  const [qSubId, setQSubId] = useState(subjects[0]?.id || '');
  const [qChapId, setQChapId] = useState('');
  const [questionText, setQuestionText] = useState('');
  
  // MCQ specifics
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIdx, setCorrectIdx] = useState(0);
  const [explanation, setExplanation] = useState('');

  // LAQ specifics
  const [keyPointsInput, setKeyPointsInput] = useState(''); // comma separated or newline
  const [sampleAnswer, setSampleAnswer] = useState('');

  // Test Series & Evaluation Hub state (4 distinct tabs)
  const [testSeriesSubTab, setTestSeriesSubTab] = useState<'UPLOAD_PAPERS' | 'UPLOAD_SOLUTIONS' | 'SUBMITTED_SHEETS' | 'PUBLISHED_RESULTS'>('UPLOAD_PAPERS');
  const [selectedPaperForSolution, setSelectedPaperForSolution] = useState<string>('');
  const [testNameInput, setTestNameInput] = useState('');
  const [testSubIdInput, setTestSubIdInput] = useState(subjects[0]?.id || 'phys');
  const [testTotalMarksInput, setTestTotalMarksInput] = useState(50);
  const [testPaperFileUrl, setTestPaperFileUrl] = useState<string | null>(null);
  const [testPaperFileType, setTestPaperFileType] = useState<'pdf' | 'image'>('pdf');
  const [testPaperFileName, setTestPaperFileName] = useState('');
  const [solutionPaperFileUrl, setSolutionPaperFileUrl] = useState<string | null>(null);
  const [solutionPaperFileType, setSolutionPaperFileType] = useState<'pdf' | 'image'>('pdf');
  const [solutionPaperFileName, setSolutionPaperFileName] = useState('');
  const [solutionTextInput, setSolutionTextInput] = useState('');
  const [isSolutionPublishedInput, setIsSolutionPublishedInput] = useState(false);
  const [testDescInput, setTestDescInput] = useState('');
  const [isCreatingTest, setIsCreatingTest] = useState(false);

  // Inbox & Evaluation Modal state
  const [inboxFilterTest, setInboxFilterTest] = useState('all');
  const [inboxSearchStudent, setInboxSearchStudent] = useState('');
  const [evaluatingSubmission, setEvaluatingSubmission] = useState<StudentTestSubmission | null>(null);

  // Notice Console states
  const [noticeTitleInput, setNoticeTitleInput] = useState('');
  const [noticeContentInput, setNoticeContentInput] = useState('');
  const [noticeCategoryInput, setNoticeCategoryInput] = useState<'General' | 'Exam Alert' | 'Batch Announcement' | 'Urgent'>('General');
  const [noticeTargetBatchInput, setNoticeTargetBatchInput] = useState('All Students');
  const [noticeImageUrlInput, setNoticeImageUrlInput] = useState('');
  const [noticeAttachmentUrlInput, setNoticeAttachmentUrlInput] = useState('');
  const [noticeAttachmentNameInput, setNoticeAttachmentNameInput] = useState('');
  const [noticeSearchQuery, setNoticeSearchQuery] = useState('');
  const [isPublishingNotice, setIsPublishingNotice] = useState(false);

  const handleNoticeImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawUrl = event.target?.result as string;
      const compressed = await compressDataUrl(rawUrl);
      setNoticeImageUrlInput(compressed);
    };
    reader.readAsDataURL(file);
  };

  const handlePublishNotice = async (e: FormEvent) => {
    e.preventDefault();
    if (!noticeTitleInput.trim() || !noticeContentInput.trim()) {
      alert('Please fill in both the Notice Title and Message Content.');
      return;
    }

    setIsPublishingNotice(true);
    try {
      const formattedDate = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const noticeData: Omit<Notice, 'id'> = {
        title: noticeTitleInput.trim(),
        content: noticeContentInput.trim(),
        category: noticeCategoryInput,
        targetBatch: noticeTargetBatchInput,
        imageUrl: noticeImageUrlInput || undefined,
        attachmentUrl: noticeAttachmentUrlInput || undefined,
        attachmentName: noticeAttachmentNameInput || undefined,
        createdAt: formattedDate,
        isExpired: false,
        createdBy: 'Admin Portal'
      };

      if (onAddNotice) {
        await onAddNotice(noticeData);
      }

      triggerNotify('📢 Notice published successfully to Student Portal!');

      // Reset form
      setNoticeTitleInput('');
      setNoticeContentInput('');
      setNoticeCategoryInput('General');
      setNoticeTargetBatchInput('All Students');
      setNoticeImageUrlInput('');
      setNoticeAttachmentUrlInput('');
      setNoticeAttachmentNameInput('');
    } catch (err) {
      console.error(err);
      alert('Failed to publish notice. Please try again.');
    } finally {
      setIsPublishingNotice(false);
    }
  };

  const handleToggleNoticeExpired = async (notice: Notice) => {
    if (onUpdateNotice) {
      await onUpdateNotice(notice.id, { isExpired: !notice.isExpired });
      triggerNotify(notice.isExpired ? 'Reactivated notice for student portal.' : 'Marked notice as expired.');
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (confirm('Are you sure you want to permanently delete this notice?')) {
      if (onDeleteNotice) {
        await onDeleteNotice(id);
        triggerNotify('Notice deleted successfully.');
      }
    }
  };

  const filteredAdminNotices = notices.filter(n => {
    if (!noticeSearchQuery.trim()) return true;
    const q = noticeSearchQuery.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      (n.category && n.category.toLowerCase().includes(q)) ||
      (n.targetBatch && n.targetBatch.toLowerCase().includes(q))
    );
  });


  const triggerNotify = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleTestPaperUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    if (isPdf && file.size > 850000) {
      alert(`PDF file size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds Firestore's 1MB document limit. Please select a PDF smaller than 800 KB, or convert pages into JPEG image files.`);
      e.target.value = '';
      return;
    }

    setTestPaperFileName(file.name);
    setTestPaperFileType(isPdf ? 'pdf' : 'image');
    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawUrl = event.target?.result as string;
      if (!isPdf) {
        const compressed = await compressDataUrl(rawUrl);
        setTestPaperFileUrl(compressed);
      } else {
        setTestPaperFileUrl(rawUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSolutionPaperUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    if (isPdf && file.size > 850000) {
      alert(`PDF file size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds Firestore's 1MB document limit. Please select a PDF smaller than 800 KB, or convert pages into JPEG image files.`);
      e.target.value = '';
      return;
    }

    setSolutionPaperFileName(file.name);
    setSolutionPaperFileType(isPdf ? 'pdf' : 'image');
    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawUrl = event.target?.result as string;
      if (!isPdf) {
        const compressed = await compressDataUrl(rawUrl);
        setSolutionPaperFileUrl(compressed);
      } else {
        setSolutionPaperFileUrl(rawUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTestSeriesPaper = async (e: FormEvent) => {
    e.preventDefault();
    if (!testNameInput.trim() || !testPaperFileUrl) {
      alert('Please enter Test Name and upload the Question Paper PDF/Image.');
      return;
    }

    setIsCreatingTest(true);
    try {
      if (onAddTestPaper) {
        const newPaperData: Omit<TestSeriesPaper, 'id'> = {
          testName: testNameInput.trim(),
          subjectId: testSubIdInput,
          totalMarks: Number(testTotalMarksInput) || 50,
          testPaperUrl: testPaperFileUrl,
          testPaperFileName: testPaperFileName || 'question_paper.pdf',
          testPaperFileType,
          isSolutionPublished: isSolutionPublishedInput,
          createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        };

        if (solutionPaperFileUrl) {
          newPaperData.solutionPaperUrl = solutionPaperFileUrl;
          newPaperData.solutionPaperFileName = solutionPaperFileName || 'solution.pdf';
          newPaperData.solutionPaperFileType = solutionPaperFileType;
        }
        if (solutionTextInput.trim()) {
          newPaperData.solutionText = solutionTextInput.trim();
        }
        if (testDescInput.trim()) {
          newPaperData.description = testDescInput.trim();
        }

        await onAddTestPaper(newPaperData);
        triggerNotify('New Test Series paper published successfully!');
        setTestNameInput('');
        setTestPaperFileUrl(null);
        setTestPaperFileName('');
        setSolutionPaperFileUrl(null);
        setSolutionPaperFileName('');
        setSolutionTextInput('');
        setTestDescInput('');
      }
    } catch (err) {
      console.error('Error creating test paper:', err);
      alert('Failed to publish test paper. Please try again.');
    } finally {
      setIsCreatingTest(false);
    }
  };

  const handleToggleSolutionPublished = async (paper: TestSeriesPaper) => {
    if (!onUpdateTestPaper) return;
    try {
      await onUpdateTestPaper(paper.id, { isSolutionPublished: !paper.isSolutionPublished });
      triggerNotify(`Solution key status updated for '${paper.testName}'`);
    } catch (err) {
      console.error(err);
    }
  };


  // AI Question Generator Handlers
  useEffect(() => {
    const related = chapters.filter(c => c.subjectId === genSubjectId);
    if (related.length > 0 && !related.some(c => c.id === genChapterId)) {
      setGenChapterId(related[0].id);
    }
  }, [genSubjectId, chapters]);

  const handleQuestionTypeChange = (type: 'SAQ' | 'LAQ') => {
    setGenQuestionType(type);
    if (type === 'SAQ') {
      setGenBatchType('Fasttrack SAQ Batch');
      setGenMarksWeightage('1-2 Marks');
    } else {
      setGenBatchType('Fasttrack LAQ Batch');
      setGenMarksWeightage('3-5 Marks');
    }
  };

  const handleToggleSource = (sourceName: string) => {
    setGenSources(prev => {
      if (prev.includes(sourceName)) {
        if (prev.length === 1) return prev;
        return prev.filter(s => s !== sourceName);
      } else {
        return [...prev, sourceName];
      }
    });
  };

  const handleGenerateAiQuestions = async (e: FormEvent) => {
    e.preventDefault();
    if (!genChapterId) {
      alert('Please select a Chapter for question generation.');
      return;
    }

    setIsGeneratingAi(true);
    setAiGenError(null);
    setAiGenProgress(`Analyzing ${genExamYear} PYQs, Test Papers & Question Banks with Gemini AI...`);
    setGeneratedMcqs([]);
    setGeneratedLaqs([]);

    try {
      const response = await fetch('/api/generate-ai-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examYear: genExamYear,
          subjectId: genSubjectId,
          chapterId: genChapterId,
          questionType: genQuestionType,
          batchType: genBatchType,
          numQuestions: genNumQuestions,
          marksWeightage: genMarksWeightage,
          sources: genSources
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `AI Generator failed with status ${response.status}`);
      }

      const data = await response.json();
      if (data.warning) {
        setAiGenError(data.warning);
      }

      const rawMcqs = data.mcqs || [];
      const rawLaqs = data.laqs || [];

      if (rawMcqs.length === 0 && rawLaqs.length === 0) {
        throw new Error('AI Engine generated 0 questions. Please try generating again.');
      }

      const formattedMcqs = rawMcqs
        .filter((m: any) => m && m.question && Array.isArray(m.options) && m.options.length === 4)
        .map((m: any, idx: number) => ({
          id: `gen-mcq-${Date.now()}-${idx}`,
          subjectId: genSubjectId,
          chapterId: genChapterId || m.chapterId,
          question: m.question,
          options: m.options,
          correctAnswerIndex: typeof m.correctAnswerIndex === 'number' && m.correctAnswerIndex >= 0 && m.correctAnswerIndex <= 3 ? m.correctAnswerIndex : 0,
          explanation: m.explanation || `WBBSE Board Exam Suggestive (${genExamYear}).`,
          marks: m.marks || (genMarksWeightage.includes('2') ? 2 : 1),
          examYear: m.examYear || genExamYear,
          sourceTag: m.sourceTag || "Sourced from Board PYQs & Test Papers",
          batchType: genBatchType
        }));

      const formattedLaqs = rawLaqs
        .filter((l: any) => l && l.question)
        .map((l: any, idx: number) => ({
          id: `gen-laq-${Date.now()}-${idx}`,
          subjectId: genSubjectId,
          chapterId: genChapterId || l.chapterId,
          question: l.question,
          keyPoints: Array.isArray(l.keyPoints) ? l.keyPoints : [],
          sampleAnswer: l.sampleAnswer || "",
          marks: l.marks || (genMarksWeightage.includes('5') ? 5 : 3),
          examYear: l.examYear || genExamYear,
          sourceTag: l.sourceTag || "Sourced from Board PYQs & Test Papers",
          batchType: genBatchType
        }));

      setGeneratedMcqs(formattedMcqs);
      setGeneratedLaqs(formattedLaqs);
      triggerNotify(`⚡ Generated ${formattedMcqs.length + formattedLaqs.length} ${genQuestionType} suggestive questions for ${genExamYear}! Review & publish below.`);

    } catch (err: any) {
      console.error(err);
      setAiGenError(err.message || 'Error occurred while generating AI questions.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleDeleteGeneratedMcq = (index: number) => {
    setGeneratedMcqs(prev => prev.filter((_, i) => i !== index));
    triggerNotify('Deleted question from draft review list.');
  };

  const handleDeleteGeneratedLaq = (index: number) => {
    setGeneratedLaqs(prev => prev.filter((_, i) => i !== index));
    triggerNotify('Deleted question from draft review list.');
  };

  const handlePublishGeneratedQuestions = () => {
    const totalToPublish = generatedMcqs.length + generatedLaqs.length;
    if (totalToPublish === 0) return;

    const cleanMcqs: MCQ[] = generatedMcqs.map(m => ({
      id: m.id,
      subjectId: m.subjectId,
      chapterId: m.chapterId,
      question: m.question,
      options: m.options,
      correctAnswerIndex: m.correctAnswerIndex,
      explanation: m.explanation
    }));

    const cleanLaqs: LAQ[] = generatedLaqs.map(l => ({
      id: l.id,
      subjectId: l.subjectId,
      chapterId: l.chapterId,
      question: l.question,
      keyPoints: l.keyPoints,
      sampleAnswer: l.sampleAnswer
    }));

    if (onImportQuestions) {
      onImportQuestions(cleanMcqs, cleanLaqs);
    } else {
      cleanMcqs.forEach(m => onAddMCQ(m));
      cleanLaqs.forEach(l => onAddLAQ(l));
    }

    const subName = getSubjectName(genSubjectId).split(' (')[0];
    const chapName = getChapterName(genChapterId);
    triggerNotify(`🎉 Published ${totalToPublish} AI-Generated Questions directly to Student Portal [${subName} -> ${chapName} -> ${genBatchType}]!`);

    setGeneratedMcqs([]);
    setGeneratedLaqs([]);
  };
  const currentFormChapters = chapters.filter((c) => c.subjectId === qSubId);

  // Submit handers
  const handleCreateSubject = (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;

    const newSub: Subject = {
      id: `sub-${Date.now()}`,
      name: subName,
      icon: subIcon,
      description: subDesc || 'Class 10 Prep Curriculum topic'
    };

    onAddSubject(newSub);
    triggerNotify(`Subject "${subName}" created successfully!`);
    
    // Reset Form
    setSubName('');
    setSubDesc('');
  };

  const handleCreateChapter = (e: FormEvent) => {
    e.preventDefault();
    if (!chapTitle.trim() || !chapSubId) return;

    const newChap: Chapter = {
      id: `chap-${Date.now()}`,
      subjectId: chapSubId,
      title: chapTitle,
      description: chapDesc || 'Study concepts, summaries, and practice'
    };

    onAddChapter(newChap);
    triggerNotify(`Chapter "${chapTitle}" created successfully!`);

    // Reset Form
    setChapTitle('');
    setChapDesc('');
  };

  const handleCreateQuestion = (e: FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    
    const targetChapterId = qChapId || currentFormChapters[0]?.id;
    if (!targetChapterId) {
      alert('Please create a Chapter for this Subject first.');
      return;
    }

    if (addType === 'MCQ') {
      // Validate options are filled
      if (options.some(opt => !opt.trim())) {
        alert('Please fill in all 4 MCQ options in Bengali.');
        return;
      }

      const newMcq: MCQ = {
        id: `mcq-${Date.now()}`,
        subjectId: qSubId,
        chapterId: targetChapterId,
        question: questionText,
        options: [...options],
        correctAnswerIndex: correctIdx,
        explanation: explanation || 'সঠিক উত্তর নির্বাচন করা হয়েছে।'
      };

      onAddMCQ(newMcq);
      triggerNotify('Multiple Choice Question (MCQ) added successfully!');

      // Reset
      setQuestionText('');
      setOptions(['', '', '', '']);
      setCorrectIdx(0);
      setExplanation('');
    } else {
      // LAQ
      if (!sampleAnswer.trim()) {
        alert('Please fill in a model paragraph answer in Bengali.');
        return;
      }

      const keyPointsList = keyPointsInput
        .split('\n')
        .map(p => p.trim())
        .filter(p => p.length > 0);

      const newLaq: LAQ = {
        id: `laq-${Date.now()}`,
        subjectId: qSubId,
        chapterId: targetChapterId,
        question: questionText,
        keyPoints: keyPointsList.length > 0 ? keyPointsList : ['উত্তরটি মুখস্থ করার জন্য মূল পয়েন্টসমূহ।'],
        sampleAnswer: sampleAnswer
      };

      onAddLAQ(newLaq);
      triggerNotify('Long Answer Question (LAQ) added successfully!');

      // Reset
      setQuestionText('');
      setKeyPointsInput('');
      setSampleAnswer('');
    }
  };

  const handleOptionChange = (idx: number, val: string) => {
    const updated = [...options];
    updated[idx] = val;
    setOptions(updated);
  };

  // Helper functions for names
  const getSubjectName = (subId: string) => {
    return subjects.find((s) => s.id === subId)?.name || subId;
  };

  const getChapterName = (chapId: string) => {
    return chapters.find((c) => c.id === chapId)?.title || chapId;
  };

  // Manual classification selectors
  const handleUpdateDraftMcqSubject = (idx: number, subId: string) => {
    setExtractedMcqs(prev => {
      const updated = [...prev];
      const related = chapters.filter(c => c.subjectId === subId);
      const defaultChapId = related.length > 0 ? related[0].id : `${subId}-1`;
      updated[idx] = { ...updated[idx], subjectId: subId, chapterId: defaultChapId };
      return updated;
    });
  };

  const handleUpdateDraftMcqChapter = (idx: number, chapId: string) => {
    setExtractedMcqs(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], chapterId: chapId };
      return updated;
    });
  };

  const handleUpdateDraftLaqSubject = (idx: number, subId: string) => {
    setExtractedLaqs(prev => {
      const updated = [...prev];
      const related = chapters.filter(c => c.subjectId === subId);
      const defaultChapId = related.length > 0 ? related[0].id : `${subId}-1`;
      updated[idx] = { ...updated[idx], subjectId: subId, chapterId: defaultChapId };
      return updated;
    });
  };

  const handleUpdateDraftLaqChapter = (idx: number, chapId: string) => {
    setExtractedLaqs(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], chapterId: chapId };
      return updated;
    });
  };

  // Helper file base64 generator
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  // Unified pipeline to extract questions
  const processBase64Data = async (base64: string, mimeType: string, fileName: string) => {
    setIsProcessing(true);
    setDistributeError(null);
    setDistributeProgress('Acquiring files & initiating offline compiler...');
    setExtractedMcqs([]);
    setExtractedLaqs([]);

    try {
      await new Promise(r => setTimeout(r, 600));
      setDistributeProgress('Prompting Gemini AI model with Class 10 Board subject-chapter constraints...');

      const response = await fetch('/api/extract-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64, mimeType, fileName })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Processing failed on status code ${response.status}`);
      }

      const data = await response.json();
      const rawMcqs = data.mcqs || [];
      const rawLaqs = data.laqs || [];

      if (rawMcqs.length === 0 && rawLaqs.length === 0) {
        throw new Error('Could not identify board questions. Please ensure text is readable.');
      }

      const validSubIds = subjects.map(s => s.id);

      // Map incoming fields to standard subjectIds & chapters
      const repairedMcqs = rawMcqs.map((m: any) => {
        let sId = m.subjectId ? m.subjectId.toLowerCase().trim() : '';
        if (['bengali', 'bangla', 'beng'].includes(sId)) sId = 'lang1';
        if (['english', 'eng', 'second language'].includes(sId)) sId = 'lang2';
        if (['mathematics', 'mathematics-1', 'maths'].includes(sId)) sId = 'math';
        if (['physical science', 'physical-science', 'physics'].includes(sId)) sId = 'phys';
        if (['life science', 'life-science', 'biology'].includes(sId)) sId = 'life';
        if (sId === 'geography') sId = 'geo';
        if (sId === 'history') sId = 'hist';

        if (!validSubIds.includes(sId)) {
          sId = validSubIds[0] || 'math';
        }

        const relatedChaps = chapters.filter(c => c.subjectId === sId);
        const validChapIds = relatedChaps.map(c => c.id);
        let cId = m.chapterId ? m.chapterId.trim() : '';

        if (!validChapIds.includes(cId)) {
          cId = validChapIds[0] || `${sId}-1`;
        }

        return {
          id: m.id || `imported-mcq-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          subjectId: sId,
          chapterId: cId,
          question: m.question || 'Parsed question content in Bengali',
          options: Array.isArray(m.options) && m.options.length === 4 ? m.options : ["Option A", "Option B", "Option C", "Option D"],
          correctAnswerIndex: typeof m.correctAnswerIndex === 'number' && m.correctAnswerIndex >= 0 && m.correctAnswerIndex <= 3 ? m.correctAnswerIndex : 0,
          explanation: m.explanation || "Class 10 Madhyamik boards official memory hint."
        };
      });

      const repairedLaqs = rawLaqs.map((l: any) => {
        let sId = l.subjectId ? l.subjectId.toLowerCase().trim() : '';
        if (['bengali', 'bangla', 'beng'].includes(sId)) sId = 'lang1';
        if (['english', 'eng', 'second language'].includes(sId)) sId = 'lang2';
        if (['mathematics', 'mathematics-1', 'maths'].includes(sId)) sId = 'math';
        if (['physical science', 'physical-science', 'physics'].includes(sId)) sId = 'phys';
        if (['life science', 'life-science', 'biology'].includes(sId)) sId = 'life';
        if (sId === 'geography') sId = 'geo';
        if (sId === 'history') sId = 'hist';

        if (!validSubIds.includes(sId)) {
          sId = validSubIds[0] || 'math';
        }

        const relatedChaps = chapters.filter(c => c.subjectId === sId);
        const validChapIds = relatedChaps.map(c => c.id);
        let cId = l.chapterId ? l.chapterId.trim() : '';

        if (!validChapIds.includes(cId)) {
          cId = validChapIds[0] || `${sId}-1`;
        }

        return {
          id: l.id || `imported-laq-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          subjectId: sId,
          chapterId: cId,
          question: l.question || 'Parsed question content in Bengali',
          keyPoints: Array.isArray(l.keyPoints) && l.keyPoints.length > 0 ? l.keyPoints : ["Key concept point A", "Key concept point B"],
          sampleAnswer: l.sampleAnswer || "Sample highly-scored answer description."
        };
      });

      setExtractedMcqs(repairedMcqs);
      setExtractedLaqs(repairedLaqs);
      triggerNotify(`Distributed! Extracted ${repairedMcqs.length} MCQs & ${repairedLaqs.length} LAQs. Review and finalize distribution below.`);
    } catch (err: any) {
      console.error(err);
      setDistributeError(err.message || 'Verification Error during AI parsing.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    await processBase64Data(base64, file.type || 'application/pdf', file.name);
  };

  const handleDrop = async (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      await processBase64Data(base64, file.type || 'application/pdf', file.name);
    }
  };

  const handleDrag = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleTextDistributeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!distributeText.trim()) return;

    // Unicode-safe binary base64 converter
    const encoded = btoa(encodeURIComponent(distributeText).replace(/%([0-9A-F]{2})/g, (_, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    }));

    await processBase64Data(encoded, 'text/plain', 'pasted_admin_question.txt');
  };

  const handleCommitDistributedQuestions = () => {
    if (extractedMcqs.length === 0 && extractedLaqs.length === 0) return;

    if (onImportQuestions) {
      onImportQuestions(extractedMcqs, extractedLaqs);
    } else {
      // Inline fallback
      extractedMcqs.forEach(m => onAddMCQ(m));
      extractedLaqs.forEach(l => onAddLAQ(l));
    }

    triggerNotify(`Database finalized! Successfully distributed ${extractedMcqs.length} MCQs and ${extractedLaqs.length} LAQs into subject chapters.`);
    setExtractedMcqs([]);
    setExtractedLaqs([]);
    setDistributeText('');
  };

  if (!isUnlocked) {
    return (
      <div className="w-full max-w-md mx-auto py-12 px-6">
        <div className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto border border-blue-500/20">
            <Icon name="Lock" size={28} />
          </div>
          
          <div className="space-y-1.5">
            <h2 className="text-lg font-black font-display tracking-tight text-white uppercase">Admin Gate Guard</h2>
            <p className="text-xs text-slate-400 font-sans leading-relaxed">
              Enter the master administrator security key to unlock the syllabus edit engine and text distributors.
            </p>
          </div>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (sessionPassword === 'TL-008') {
                setIsUnlocked(true);
                setSessionError(false);
              } else {
                setSessionError(true);
              }
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Bypass Access Key</label>
              <input
                type="password"
                placeholder="••••••"
                value={sessionPassword}
                onChange={(e) => {
                  setSessionPassword(e.target.value);
                  setSessionError(false);
                }}
                className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-sm font-mono tracking-widest text-center text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {sessionError && (
              <p className="text-xs text-rose-400 font-bold font-mono">❌ Access Denied: Incorrect Security Key</p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer tracking-widest uppercase font-mono shadow-md"
            >
              Verify Security Authorization
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      
      {/* Title & notification banners */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
            <Icon name="Shield" size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold font-display tracking-tight text-white">Intellect IQ Master Portal</h1>
              <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                RBAC SECURED
              </span>
            </div>
            <p className="text-xs text-slate-300 font-sans">
              Separated Master Portal • DB Management, Test Series Evaluation & Encrypted Student Password Vault
            </p>
          </div>
        </div>

        {/* Console sub navigation */}
        <div className="flex flex-wrap bg-slate-800 p-1.5 rounded-xl border border-slate-700/60 self-start sm:sm-auto shrink-0 font-mono tracking-wider gap-1">
          <button
            onClick={() => setActiveTab('CONSOLE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'CONSOLE' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            DB CONSOLE
          </button>
          <button
            onClick={() => setActiveTab('TEST_SERIES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'TEST_SERIES' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon name="BookOpen" size={13} />
            <span>TEST SERIES & HUB</span>
            {submissions.filter(s => s.status === 'submitted').length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-rose-400/20 text-rose-300 rounded-full text-[10px] font-mono border border-rose-400/30">
                {submissions.filter(s => s.status === 'submitted').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('NOTICES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'NOTICES' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon name="Megaphone" size={13} />
            <span>MANAGE NOTICES</span>
            {notices.filter(n => !n.isExpired).length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-400/20 text-amber-300 rounded-full text-[10px] font-mono border border-amber-400/30">
                {notices.filter(n => !n.isExpired).length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('STUDENT_TRACKER')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'STUDENT_TRACKER' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon name="Users" size={13} />
            <span>STUDENT TRACKER</span>
            {studentSessions.filter(s => s.status === 'active').length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-emerald-400/20 text-emerald-300 rounded-full text-[10px] font-mono border border-emerald-400/30">
                {studentSessions.filter(s => s.status === 'active').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('TEXT_DISTRIBUTOR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'TEXT_DISTRIBUTOR' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ⚡ TEXT DISTRIBUTOR
          </button>
          <button
            onClick={() => setActiveTab('ADD_QUESTION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'ADD_QUESTION' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            + ADD QUESTION
          </button>
          <button
            onClick={() => setActiveTab('ADD_STRUCTURE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'ADD_STRUCTURE' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            STRUCTURE
          </button>
        </div>
      </div>

      {/* Floating alert */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-4 bg-emerald-600 text-white font-bold text-sm rounded-xl flex items-center gap-2 shadow-lg"
          >
            <Icon name="Check" size={18} />
            <span>{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB: TEST SERIES & EVALUATION HUB */}
      {activeTab === 'TEST_SERIES' && (
        <div className="space-y-6">
          
          {/* Sub Navigation Bar - 4 Distinct Admin Hub Tabs */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Icon name="BookOpen" size={20} className="text-rose-600" />
                Test Series & Evaluation Admin Hub
              </h2>
              <p className="text-xs text-slate-500">
                Manage test papers, publish solution keys, evaluate student answer sheets with Custom Check or Gemini AI, and release results.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl w-full lg:w-auto">
              <button
                onClick={() => setTestSeriesSubTab('UPLOAD_PAPERS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  testSeriesSubTab === 'UPLOAD_PAPERS' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon name="Upload" size={14} />
                1. Upload Test Papers
              </button>

              <button
                onClick={() => setTestSeriesSubTab('UPLOAD_SOLUTIONS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  testSeriesSubTab === 'UPLOAD_SOLUTIONS' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon name="FileCheck" size={14} />
                2. Upload Test Solutions
              </button>

              <button
                onClick={() => setTestSeriesSubTab('SUBMITTED_SHEETS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  testSeriesSubTab === 'SUBMITTED_SHEETS' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon name="Edit3" size={14} />
                3. Submitted Answer Sheets
                {submissions.filter(s => s.status === 'submitted').length > 0 && (
                  <span className="px-1.5 py-0.2 bg-rose-200 text-rose-800 rounded-full text-[10px] font-bold">
                    {submissions.filter(s => s.status === 'submitted').length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setTestSeriesSubTab('PUBLISHED_RESULTS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  testSeriesSubTab === 'PUBLISHED_RESULTS' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon name="Award" size={14} />
                4. Published Results
                {submissions.filter(s => s.isResultPublished).length > 0 && (
                  <span className="px-1.5 py-0.2 bg-emerald-200 text-emerald-800 rounded-full text-[10px] font-bold">
                    {submissions.filter(s => s.isResultPublished).length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* TAB 1: UPLOAD TEST PAPERS */}
          {testSeriesSubTab === 'UPLOAD_PAPERS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form: Upload New Test Question Paper */}
              <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Icon name="Upload" size={16} className="text-rose-600" />
                  Upload & Distribute Question Paper PDF
                </h3>

                <form onSubmit={handleCreateTestSeriesPaper} className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Test Title / Name *</label>
                    <input
                      type="text"
                      value={testNameInput}
                      onChange={(e) => setTestNameInput(e.target.value)}
                      placeholder="e.g. Model Test 1 - Physical Science Light & Optics"
                      required
                      className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Subject *</label>
                      <select
                        value={testSubIdInput}
                        onChange={(e) => setTestSubIdInput(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
                      >
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Total Marks *</label>
                      <input
                        type="number"
                        value={testTotalMarksInput}
                        onChange={(e) => setTestTotalMarksInput(Number(e.target.value))}
                        required
                        className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-rose-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Question Paper PDF / Image File *</label>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleTestPaperUpload}
                      required={!testPaperFileUrl}
                      className="w-full p-2 border border-slate-300 rounded-xl bg-slate-50 text-slate-600 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-rose-100 file:text-rose-700 hover:file:bg-rose-200"
                    />
                    {testPaperFileName && (
                      <p className="text-[11px] text-emerald-600 font-medium mt-1">✔ File Attached: {testPaperFileName}</p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Brief Test Instructions / Syllabus (Optional)</label>
                    <textarea
                      value={testDescInput}
                      onChange={(e) => setTestDescInput(e.target.value)}
                      placeholder="Write syllabus coverage or special instructions for students..."
                      rows={2}
                      className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isCreatingTest || !testPaperFileUrl}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md shadow-rose-600/20 transition disabled:opacity-50"
                  >
                    {isCreatingTest ? 'Publishing Test Paper...' : 'Publish Test Paper to Student Portal'}
                  </button>
                </form>
              </div>

              {/* List of Published Question Papers */}
              <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
                  <span>Published Question Papers ({testPapers.length})</span>
                  <span className="text-xs text-slate-500 font-normal">Active in Student Portal</span>
                </h3>

                {testPapers.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    No test papers uploaded yet. Use the left form to upload your first Question Paper PDF.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                    {testPapers.map(paper => (
                      <div key={paper.id} className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-100 text-rose-800">
                              {subjects.find(s => s.id === paper.subjectId)?.name || paper.subjectId.toUpperCase()}
                            </span>
                            <span className="font-bold text-slate-900 text-sm">{paper.testName}</span>
                          </div>
                          <p className="text-slate-500">
                            Max Marks: <strong className="text-slate-800">{paper.totalMarks}</strong> • Uploaded: {paper.createdAt}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              setSelectedPaperForSolution(paper.id);
                              setTestSeriesSubTab('UPLOAD_SOLUTIONS');
                            }}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
                          >
                            + Solution Key
                          </button>

                          <button
                            onClick={() => {
                              if (confirm(`Delete test paper '${paper.testName}'?`)) {
                                onDeleteTestPaper?.(paper.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                            title="Delete paper"
                          >
                            <Icon name="Trash2" size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD TEST SOLUTIONS */}
          {testSeriesSubTab === 'UPLOAD_SOLUTIONS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form to attach / publish Solution Key PDF */}
              <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Icon name="FileCheck" size={16} className="text-emerald-600" />
                  Upload & Publish Official Solution PDF
                </h3>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (!selectedPaperForSolution) {
                    alert('Please select a Test Paper first.');
                    return;
                  }
                  const paper = testPapers.find(t => t.id === selectedPaperForSolution);
                  if (!paper) return;

                  if (onUpdateTestPaper) {
                    await onUpdateTestPaper(paper.id, {
                      solutionPaperUrl: solutionPaperFileUrl || paper.solutionPaperUrl,
                      solutionPaperFileName: solutionPaperFileName || paper.solutionPaperFileName,
                      solutionPaperFileType: solutionPaperFileType || paper.solutionPaperFileType,
                      solutionText: solutionTextInput || paper.solutionText,
                      isSolutionPublished: isSolutionPublishedInput
                    });
                    triggerNotify(`Solution updated for test '${paper.testName}'!`);
                  }
                }} className="space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Select Target Test Series Paper *</label>
                    <select
                      value={selectedPaperForSolution}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setSelectedPaperForSolution(pid);
                        const found = testPapers.find(t => t.id === pid);
                        if (found) {
                          setIsSolutionPublishedInput(found.isSolutionPublished || false);
                          setSolutionTextInput(found.solutionText || '');
                        }
                      }}
                      required
                      className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
                    >
                      <option value="">-- Choose Test Paper --</option>
                      {testPapers.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.testName} ({subjects.find(s => s.id === t.subjectId)?.name || t.subjectId})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Upload Official Solution PDF / Image *</label>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleSolutionPaperUpload}
                      className="w-full p-2 border border-slate-300 rounded-xl bg-slate-50 text-slate-600 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-700 hover:file:bg-emerald-200"
                    />
                    {solutionPaperFileName && (
                      <p className="text-[11px] text-emerald-600 font-medium mt-1">✔ Solution File: {solutionPaperFileName}</p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Solution Answer Key Notes / Guidelines (Optional)</label>
                    <textarea
                      value={solutionTextInput}
                      onChange={(e) => setSolutionTextInput(e.target.value)}
                      placeholder="Enter model answer key summary, marking scheme, or important formulas..."
                      rows={3}
                      className="w-full p-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200">
                    <div>
                      <span className="font-bold text-emerald-900 block">Release Solution PDF to Students</span>
                      <span className="text-[10px] text-emerald-700">When enabled, students can download this solution key.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSolutionPublishedInput}
                      onChange={(e) => setIsSolutionPublishedInput(e.target.checked)}
                      className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!selectedPaperForSolution}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition disabled:opacity-50"
                  >
                    Save & Publish Solution Key
                  </button>
                </form>
              </div>

              {/* Table of Test Papers and Solution Statuses */}
              <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
                  <span>Test Solution Status Overview</span>
                  <span className="text-xs text-slate-500 font-normal">Release controls</span>
                </h3>

                {testPapers.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    No test papers created yet. Upload test papers first.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                    {testPapers.map(paper => (
                      <div key={paper.id} className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{paper.testName}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                              paper.solutionPaperUrl ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {paper.solutionPaperUrl ? 'Solution Attached' : 'No Solution File'}
                            </span>
                            <span className="text-slate-500">
                              {paper.isSolutionPublished ? '✔ Released to Students' : '🔒 Solution Locked'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              setSelectedPaperForSolution(paper.id);
                              setIsSolutionPublishedInput(paper.isSolutionPublished || false);
                              setSolutionTextInput(paper.solutionText || '');
                            }}
                            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition"
                          >
                            Edit Solution
                          </button>

                          <button
                            onClick={() => handleToggleSolutionPublished(paper)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1 ${
                              paper.isSolutionPublished 
                                ? 'bg-emerald-600 text-white shadow' 
                                : 'bg-slate-700 text-white'
                            }`}
                          >
                            <Icon name={paper.isSolutionPublished ? 'Check' : 'Lock'} size={12} />
                            {paper.isSolutionPublished ? 'Published' : 'Publish Solution'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SUBMITTED ANSWER SHEETS */}
          {testSeriesSubTab === 'SUBMITTED_SHEETS' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={inboxSearchStudent}
                    onChange={(e) => setInboxSearchStudent(e.target.value)}
                    placeholder="Search by student name..."
                    className="px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 w-48 sm:w-60"
                  />

                  <select
                    value={inboxFilterTest}
                    onChange={(e) => setInboxFilterTest(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                  >
                    <option value="all">All Test Series</option>
                    {testPapers.map(t => (
                      <option key={t.id} value={t.id}>{t.testName}</option>
                    ))}
                  </select>
                </div>

                <div className="text-xs font-semibold text-slate-500 self-center">
                  Total Submissions: {submissions.length}
                </div>
              </div>

              {submissions.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No student answer sheets submitted yet. Students can submit answer sheets from their Student Portal.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-900 text-white font-mono uppercase text-[11px]">
                      <tr>
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Test Paper Name</th>
                        <th className="p-3">Submitted At</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Score</th>
                        <th className="p-3 text-right">Evaluation Modes & Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-sans">
                      {submissions
                        .filter(s => {
                          const matchStudent = !inboxSearchStudent || s.studentName.toLowerCase().includes(inboxSearchStudent.toLowerCase());
                          const matchTest = inboxFilterTest === 'all' || s.testId === inboxFilterTest;
                          return matchStudent && matchTest;
                        })
                        .map(sub => (
                          <tr key={sub.id} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-bold text-slate-900">{sub.studentName}</td>
                            <td className="p-3 font-medium text-slate-700">{sub.testName}</td>
                            <td className="p-3 text-slate-500 text-[11px]">{sub.submittedAt}</td>
                            <td className="p-3">
                              <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                                sub.status === 'checked' 
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                                  : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                              }`}>
                                {sub.status === 'checked' ? 'Checked' : 'Under Evaluation'}
                              </span>
                            </td>
                            <td className="p-3 font-bold text-rose-600">
                              {sub.status === 'checked' ? `${sub.scoreObtained} / ${sub.totalMarks}` : '-'}
                            </td>
                            <td className="p-3 text-right space-x-2">
                              {/* Evaluation Button (Custom Check / Gemini AI) */}
                              <button
                                onClick={() => setEvaluatingSubmission(sub)}
                                className="py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition shadow-sm inline-flex items-center gap-1.5"
                              >
                                <Icon name="Edit3" size={13} />
                                Evaluate Sheet (Custom / AI)
                              </button>

                              {/* Publish Result Button */}
                              <button
                                onClick={async () => {
                                  if (onUpdateSubmission) {
                                    await onUpdateSubmission(sub.id, { isResultPublished: !sub.isResultPublished, status: !sub.isResultPublished ? 'checked' : 'evaluating' });
                                    triggerNotify(`Result published status updated for '${sub.studentName}'!`);
                                  }
                                }}
                                className={`py-1.5 px-2.5 rounded-xl font-bold text-[11px] border transition ${
                                  sub.isResultPublished 
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow' 
                                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {sub.isResultPublished ? 'Result Released' : 'Publish Result'}
                              </button>

                              <button
                                onClick={() => {
                                  if (confirm(`Delete submission by '${sub.studentName}'?`)) {
                                    onDeleteSubmission?.(sub.id);
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                                title="Delete submission"
                              >
                                <Icon name="Trash2" size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PUBLISHED RESULTS */}
          {testSeriesSubTab === 'PUBLISHED_RESULTS' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Icon name="Award" size={18} className="text-emerald-600" />
                    Published Student Results & Evaluated Answer Sheets
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review published scores, teacher feedback, and manage result visibility for student profiles.
                  </p>
                </div>

                <div className="text-xs font-semibold text-slate-500 self-center">
                  Published Count: {submissions.filter(s => s.isResultPublished).length}
                </div>
              </div>

              {submissions.filter(s => s.isResultPublished).length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No results published yet. Evaluate answer sheets in the "Submitted Answer Sheets" tab and click "Publish Result".
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {submissions.filter(s => s.isResultPublished).map(sub => (
                    <div key={sub.id} className="p-5 border border-slate-200 rounded-2xl bg-white shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Result Released
                          </span>
                          <span className="text-xs font-bold text-rose-600">
                            {sub.scoreObtained} / {sub.totalMarks} Marks
                          </span>
                        </div>

                        <h4 className="text-base font-bold text-slate-900">{sub.studentName}</h4>
                        <p className="text-xs font-medium text-slate-600">{sub.testName}</p>
                        <p className="text-[10px] text-slate-400 mt-1">Evaluated on {sub.evaluatedAt || sub.submittedAt}</p>

                        {sub.adminFeedback && (
                          <p className="text-xs text-slate-700 mt-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 leading-relaxed italic">
                            "{sub.adminFeedback}"
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => setEvaluatingSubmission(sub)}
                          className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <Icon name="Edit3" size={14} />
                          Review / Re-grade
                        </button>

                        <button
                          onClick={async () => {
                            if (onUpdateSubmission) {
                              await onUpdateSubmission(sub.id, { isResultPublished: false });
                              triggerNotify(`Result unpublished for ${sub.studentName}`);
                            }
                          }}
                          className="py-2 px-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition"
                        >
                          Unpublish
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modal: Interactive Red Pen Canvas & Gemini AI Evaluation Editor */}
          {evaluatingSubmission && (
            <InteractiveCanvasEditor
              submission={evaluatingSubmission}
              testPaper={testPapers.find(t => t.id === evaluatingSubmission.testId)}
              onSave={async (updatedFields) => {
                if (onUpdateSubmission) {
                  await onUpdateSubmission(evaluatingSubmission.id, updatedFields);
                  triggerNotify(`Evaluation saved for ${evaluatingSubmission.studentName}!`);
                }
              }}
              onClose={() => setEvaluatingSubmission(null)}
            />
          )}

        </div>
      )}

      {/* TAB: MANAGE NOTICES / ANNOUNCEMENT CONSOLE */}
      {activeTab === 'NOTICES' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Icon name="Megaphone" className="w-5 h-5 text-amber-600" />
                  Notice Console & Announcement Manager
                </h2>
                <p className="text-xs text-slate-500">
                  Publish official announcements, exam alerts, and study directives directly to student notification drawers in real-time.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full font-mono font-bold text-xs">
                  {notices.length} Total Notices
                </span>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full font-mono font-bold text-xs">
                  {notices.filter(n => !n.isExpired).length} Active
                </span>
              </div>
            </div>

            {/* Form: Add New Notice */}
            <form onSubmit={handlePublishNotice} className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Icon name="PlusCircle" className="w-4 h-4 text-indigo-600" />
                Publish New Notice
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Notice Title *</label>
                  <input
                    type="text"
                    value={noticeTitleInput}
                    onChange={(e) => setNoticeTitleInput(e.target.value)}
                    placeholder="e.g. Madhyamik 2027 Mathematics Suggestion Released!"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Category / Tag *</label>
                  <select
                    value={noticeCategoryInput}
                    onChange={(e) => setNoticeCategoryInput(e.target.value as any)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="General">📢 General Notice</option>
                    <option value="Exam Alert">⚡ Exam Alert</option>
                    <option value="Batch Announcement">🎓 Batch Announcement</option>
                    <option value="Urgent">🚨 Urgent Directive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Student Batch</label>
                  <select
                    value={noticeTargetBatchInput}
                    onChange={(e) => setNoticeTargetBatchInput(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="All Students">All Enrolled Students</option>
                    <option value="Fasttrack SAQ Batch">Fasttrack SAQ Batch</option>
                    <option value="Fasttrack LAQ Batch">Fasttrack LAQ Batch</option>
                    <option value="Test Series Enrolled">Test Series Enrolled Candidates</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Optional Banner / Media Image</label>
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold rounded-xl text-xs border border-indigo-200 transition-colors flex items-center gap-1.5 shrink-0">
                      <Icon name="UploadCloud" className="w-4 h-4" />
                      Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleNoticeImageUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={noticeImageUrlInput}
                      onChange={(e) => setNoticeImageUrlInput(e.target.value)}
                      placeholder="Or paste Image URL..."
                      className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    {noticeImageUrlInput && (
                      <button
                        type="button"
                        onClick={() => setNoticeImageUrlInput('')}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remove Image"
                      >
                        <Icon name="Trash2" className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Live Image Banner Preview */}
              {noticeImageUrlInput && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900/5 max-h-40 flex items-center justify-center p-2">
                  <img src={noticeImageUrlInput} alt="Banner Preview" className="max-h-36 object-contain rounded-lg" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-slate-900/80 text-white rounded text-[10px] font-mono">
                    Banner Preview
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Attachment Link URL (Optional)</label>
                  <input
                    type="url"
                    value={noticeAttachmentUrlInput}
                    onChange={(e) => setNoticeAttachmentUrlInput(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Attachment Title (Optional)</label>
                  <input
                    type="text"
                    value={noticeAttachmentNameInput}
                    onChange={(e) => setNoticeAttachmentNameInput(e.target.value)}
                    placeholder="e.g. Download Math Formula PDF"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Message / Content (Bengali/English) *</label>
                <textarea
                  rows={4}
                  value={noticeContentInput}
                  onChange={(e) => setNoticeContentInput(e.target.value)}
                  placeholder="মাধ্যমিক ২০২৭ পরীক্ষার্থীদের জন্য জরুরি বিজ্ঞপ্তি..."
                  required
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isPublishingNotice}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Icon name="Megaphone" className="w-4 h-4" />
                  {isPublishingNotice ? 'Publishing Notice...' : 'Publish Notice to Student Portal'}
                </button>
              </div>
            </form>

            {/* Previously Sent Notices List */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Icon name="History" className="w-4 h-4 text-slate-600" />
                  Published Notices History ({notices.length})
                </h3>

                <input
                  type="text"
                  value={noticeSearchQuery}
                  onChange={(e) => setNoticeSearchQuery(e.target.value)}
                  placeholder="Search notices..."
                  className="p-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
                />
              </div>

              {filteredAdminNotices.length === 0 ? (
                <div className="text-center p-8 bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                  No published notices match your search criteria.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredAdminNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className={`p-4 rounded-2xl border bg-white shadow-xs space-y-3 relative ${
                        notice.isExpired ? 'opacity-60 border-slate-200 bg-slate-50' : 'border-indigo-100 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mb-1 ${
                            notice.category === 'Urgent' ? 'bg-rose-100 text-rose-800' :
                            notice.category === 'Exam Alert' ? 'bg-amber-100 text-amber-800' :
                            notice.category === 'Batch Announcement' ? 'bg-indigo-100 text-indigo-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {notice.category || 'General'}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">{notice.title}</h4>
                          <p className="text-[10px] text-slate-400">{notice.createdAt} • Target: {notice.targetBatch || 'All'}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleToggleNoticeExpired(notice)}
                            className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                              notice.isExpired
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            }`}
                            title={notice.isExpired ? 'Reactivate Notice' : 'Mark Expired'}
                          >
                            {notice.isExpired ? 'Reactivate' : 'Expire'}
                          </button>
                          <button
                            onClick={() => handleDeleteNotice(notice.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Notice"
                          >
                            <Icon name="Trash2" className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed line-clamp-3">
                        {notice.content}
                      </p>

                      {notice.imageUrl && (
                        <div className="rounded-lg overflow-hidden border border-slate-200 max-h-28 bg-slate-100">
                          <img src={notice.imageUrl} alt="Notice media" className="w-full h-28 object-cover" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      {/* TAB: LIVE STUDENT TRACKER & USER MANAGEMENT */}
      {activeTab === 'STUDENT_TRACKER' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Active Online Students */}
            <div className="bg-slate-900 border border-emerald-500/30 p-5 rounded-2xl text-white shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  Active Students
                </p>
                <p className="text-3xl font-black font-mono text-white">
                  {studentSessions.filter(s => s.status === 'active').length}
                </p>
                <p className="text-[11px] text-slate-400 font-sans">Currently logged in</p>
              </div>
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                <Icon name="Users" size={28} />
              </div>
            </div>

            {/* Total Sessions Tracked */}
            <div className="bg-slate-900 border border-blue-500/30 p-5 rounded-2xl text-white shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[11px] font-mono font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Icon name="Activity" size={14} />
                  Total Sessions
                </p>
                <p className="text-3xl font-black font-mono text-white">
                  {studentSessions.length}
                </p>
                <p className="text-[11px] text-slate-400 font-sans">Recorded student logins</p>
              </div>
              <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                <Icon name="Clock" size={28} />
              </div>
            </div>

            {/* Permanently Banned Students */}
            <div className="bg-slate-900 border border-rose-500/30 p-5 rounded-2xl text-white shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[11px] font-mono font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Icon name="ShieldAlert" size={14} />
                  Banned List
                </p>
                <p className="text-3xl font-black font-mono text-white">
                  {bannedStudents.length}
                </p>
                <p className="text-[11px] text-slate-400 font-sans">Blocked from portal</p>
              </div>
              <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
                <Icon name="UserX" size={28} />
              </div>
            </div>
          </div>

          {/* Active / Recent Students Table Card */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/60">
              <div>
                <h3 className="font-bold text-slate-900 text-base font-display flex items-center gap-2">
                  <Icon name="Users" size={18} className="text-blue-600" />
                  <span>a) Active / Recent Students Table</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time session tracker, device identification & active enforcement controls.
                </p>
              </div>

              {/* Search filter */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search student or device..."
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                    className="px-3 py-2 pl-8 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-56 font-sans font-medium"
                  />
                  <div className="absolute left-2.5 top-2.5 text-slate-400">
                    <Icon name="Search" size={13} />
                  </div>
                </div>
              </div>
            </div>

            {/* Table 1 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 text-slate-600 font-mono uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 pl-5">Student Name</th>
                    <th className="p-3.5">Student Password</th>
                    <th className="p-3.5">Login Time</th>
                    <th className="p-3.5">Device / IP ID</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 pr-5 text-right">Admin Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                  {studentSessions
                    .filter(s => 
                      s.name.toLowerCase().includes(searchStudent.toLowerCase()) || 
                      (s.deviceId && s.deviceId.toLowerCase().includes(searchStudent.toLowerCase()))
                    )
                    .length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 font-mono">
                        No active student sessions recorded yet. Active logins will appear here live.
                      </td>
                    </tr>
                  ) : (
                    studentSessions
                      .filter(s => 
                        s.name.toLowerCase().includes(searchStudent.toLowerCase()) || 
                        (s.deviceId && s.deviceId.toLowerCase().includes(searchStudent.toLowerCase()))
                      )
                      .map((session) => {
                        const isActive = session.status === 'active';
                        const isBanned = session.banned || bannedStudents.some(
                          b => (b.deviceId && b.deviceId === session.deviceId) || b.name.toLowerCase() === session.name.toLowerCase()
                        );

                        const sessionAcc = studentAccountsMap[session.name.trim().toLowerCase()];
                        const rawEncrypted = session.passwordEncrypted || sessionAcc?.passwordEncrypted || '';
                        const plainPass = decryptStudentPassword(rawEncrypted);
                        const isPassVisible = !!visiblePasswordIds[session.id] || !!visiblePasswordIds[session.name.toLowerCase()];

                        return (
                          <tr key={session.id} className="hover:bg-slate-50/80 transition">
                            {/* Student Name */}
                            <td className="p-3.5 pl-5">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                                  isBanned ? 'bg-rose-100 text-rose-700 border border-rose-200' : isActive ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-200 text-slate-700'
                                }`}>
                                  {session.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                    <span>{session.name}</span>
                                    {isBanned && (
                                      <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[9px] font-mono uppercase font-extrabold border border-rose-200">
                                        Banned Device
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-mono">Session: {session.id.substring(0, 15)}...</p>
                                </div>
                              </div>
                            </td>

                            {/* Student Password (Encrypted & Admin Protected) */}
                            <td className="p-3.5">
                              {plainPass ? (
                                <div className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg">
                                  <Icon name="Lock" size={12} className="text-amber-600" />
                                  <span className="font-mono text-xs font-extrabold text-slate-800">
                                    {isPassVisible ? plainPass : '••••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => togglePasswordVisibility(session.id)}
                                    title={isPassVisible ? "Hide Password" : "Show Student Password"}
                                    className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition cursor-pointer"
                                  >
                                    <Icon name={isPassVisible ? "EyeOff" : "Eye"} size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(plainPass);
                                      triggerNotify(`Copied password for ${session.name}`);
                                    }}
                                    title="Copy Password"
                                    className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded transition cursor-pointer"
                                  >
                                    <Icon name="Copy" size={12} />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-mono italic">Protected / Unset</span>
                              )}
                            </td>

                            {/* Timestamp */}
                            <td className="p-3.5 font-mono text-slate-600">
                              {session.loginTime || 'Just now'}
                            </td>

                            {/* Device / IP Fingerprint */}
                            <td className="p-3.5">
                              <div className="font-mono text-xs text-indigo-700 font-bold bg-indigo-50 px-2 py-1 rounded border border-indigo-100 inline-flex items-center gap-1.5">
                                <Icon name="Smartphone" size={13} className="text-indigo-500" />
                                <span>{session.deviceId || 'DEV-GENERIC'}</span>
                              </div>
                              {session.deviceInfo && (
                                <p className="text-[10px] text-slate-400 font-sans mt-0.5 truncate max-w-[160px]" title={session.deviceInfo}>
                                  {session.deviceInfo}
                                </p>
                              )}
                            </td>

                            {/* Status Indicator */}
                            <td className="p-3.5">
                              {isBanned ? (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 text-rose-700 rounded-full font-mono font-bold text-[10px] border border-rose-200">
                                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                                  <span>BANNED</span>
                                </div>
                              ) : isActive ? (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full font-mono font-bold text-[10px] border border-emerald-200">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                  <span>ACTIVE ONLINE</span>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-mono font-bold text-[10px] border border-slate-200">
                                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                                  <span>OFFLINE</span>
                                </div>
                              )}
                            </td>

                            {/* Action Buttons */}
                            <td className="p-3.5 pr-5 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {/* Force Logout Button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onForceLogout) {
                                      onForceLogout(session.id);
                                      triggerNotify(`Force logged out student ${session.name}`);
                                    }
                                  }}
                                  disabled={!isActive || isBanned}
                                  title="Terminates this active session immediately"
                                  className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-30 disabled:cursor-not-allowed text-amber-700 font-bold text-[11px] rounded-lg border border-amber-300/40 transition flex items-center gap-1 cursor-pointer font-mono"
                                >
                                  <Icon name="LogOut" size={12} />
                                  <span>Force Logout</span>
                                </button>

                                {/* Ban Device Button */}
                                {isBanned ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onUnbanStudent) {
                                        onUnbanStudent(session.name, session.deviceId);
                                        triggerNotify(`Unbanned device for ${session.name}`);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] rounded-lg border border-emerald-200 transition flex items-center gap-1 cursor-pointer font-mono"
                                  >
                                    <Icon name="UserCheck" size={12} />
                                    <span>Unban Device</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onBanStudent) {
                                        onBanStudent(session.name, session.deviceId, session.id, session.deviceInfo);
                                        triggerNotify(`Banned device ${session.deviceId || session.name}`);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer font-mono"
                                  >
                                    <Icon name="ShieldAlert" size={12} />
                                    <span>Ban Device</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table b) Registered Student Accounts & Passwords Vault */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/60">
              <div>
                <h3 className="font-bold text-slate-900 text-base font-display flex items-center gap-2">
                  <Icon name="KeyRound" size={18} className="text-amber-600" />
                  <span>b) Registered Student Accounts & Passwords Vault</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Encrypted passwords & account history strictly accessible to authorized administrators.
                </p>
              </div>
              <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full font-mono font-bold text-xs">
                {Object.keys(studentAccountsMap).length} Registered Accounts
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 text-slate-600 font-mono uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 pl-5">Student Username</th>
                    <th className="p-3.5">Encrypted Password</th>
                    <th className="p-3.5">Plain Password (Admin Only)</th>
                    <th className="p-3.5">Account Created</th>
                    <th className="p-3.5 pr-5 text-right">Progress History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                  {Object.keys(studentAccountsMap).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 font-mono">
                        No registered student accounts found in database yet. New student logins will populate here.
                      </td>
                    </tr>
                  ) : (
                    (Object.values(studentAccountsMap) as StudentAccount[]).map((acc: StudentAccount) => {
                      const plainPass = decryptStudentPassword(acc.passwordEncrypted);
                      const isPassVisible = !!visiblePasswordIds[acc.username.toLowerCase()];

                      return (
                        <tr key={acc.username} className="hover:bg-slate-50/80 transition">
                          {/* Username */}
                          <td className="p-3.5 pl-5 font-bold text-slate-900">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-extrabold flex items-center justify-center text-xs">
                                {acc.displayName.charAt(0).toUpperCase()}
                              </div>
                              <span>{acc.displayName}</span>
                            </div>
                          </td>

                          {/* Encrypted Password string */}
                          <td className="p-3.5 font-mono text-[10px] text-slate-400 truncate max-w-[140px]" title={acc.passwordEncrypted}>
                            {acc.passwordEncrypted ? `${acc.passwordEncrypted.substring(0, 16)}...` : 'N/A'}
                          </td>

                          {/* Decrypted Password */}
                          <td className="p-3.5">
                            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                              <Icon name="Lock" size={12} className="text-amber-600" />
                              <span className="font-mono text-xs font-extrabold text-amber-900">
                                {isPassVisible ? plainPass : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(acc.username.toLowerCase())}
                                title={isPassVisible ? "Hide Password" : "Show Student Password"}
                                className="p-1 text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded transition cursor-pointer"
                              >
                                <Icon name={isPassVisible ? "EyeOff" : "Eye"} size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(plainPass);
                                  triggerNotify(`Copied password for ${acc.displayName}`);
                                }}
                                title="Copy Password"
                                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded transition cursor-pointer"
                              >
                                <Icon name="Copy" size={12} />
                              </button>
                            </div>
                          </td>

                          {/* Created date */}
                          <td className="p-3.5 font-mono text-slate-500 text-[11px]">
                            {acc.createdAt ? new Date(acc.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent'}
                          </td>

                          {/* Progress history summary */}
                          <td className="p-3.5 pr-5 text-right font-mono text-[11px]">
                            <span className="bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded border border-blue-100">
                              {acc.stats?.mcqAnswered || 0} Solved
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table c) Banned Users / Blocklist Table */}
          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl shadow-md overflow-hidden">
            <div className="p-5 border-b border-rose-900/40 flex items-center justify-between bg-rose-950/30">
              <div>
                <h3 className="font-bold text-white text-base font-display flex items-center gap-2">
                  <Icon name="ShieldAlert" size={18} className="text-rose-400" />
                  <span>b) Banned Users / Blocklist Table</span>
                </h3>
                <p className="text-xs text-rose-300/70 font-sans">
                  Enforced Device IDs & User accounts blocked from logging into the Student Portal.
                </p>
              </div>
              <span className="px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full font-mono font-bold text-xs">
                {bannedStudents.length} Banned Entries
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-rose-300 font-mono uppercase text-[10px] tracking-wider border-b border-rose-900/40">
                  <tr>
                    <th className="p-3.5 pl-5">Banned Device ID / IP</th>
                    <th className="p-3.5">Student Name</th>
                    <th className="p-3.5">Ban Date & Time</th>
                    <th className="p-3.5 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200 font-medium font-mono">
                  {bannedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-500 font-mono">
                        No devices or users are currently banned.
                      </td>
                    </tr>
                  ) : (
                    bannedStudents.map((b) => (
                      <tr key={b.id} className="hover:bg-rose-950/20 transition">
                        {/* Device ID / IP */}
                        <td className="p-3.5 pl-5">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded font-bold text-xs">
                            <Icon name="Smartphone" size={13} className="text-rose-400" />
                            <span>{b.deviceId || b.id || 'DEV-GENERIC'}</span>
                          </div>
                          {b.deviceInfo && (
                            <p className="text-[10px] text-slate-400 font-sans mt-0.5">{b.deviceInfo}</p>
                          )}
                        </td>

                        {/* Student Name */}
                        <td className="p-3.5 font-bold text-white">
                          {b.name || 'Unknown Student'}
                        </td>

                        {/* Ban Date */}
                        <td className="p-3.5 text-slate-400 text-[11px]">
                          {b.bannedAt || 'Recent'}
                        </td>

                        {/* Unban Action */}
                        <td className="p-3.5 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              if (onUnbanStudent) {
                                onUnbanStudent(b.name, b.deviceId);
                                triggerNotify(`Unbanned / Restored access for ${b.name || b.deviceId}`);
                              }
                            }}
                            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow transition inline-flex items-center gap-1.5 cursor-pointer font-mono"
                          >
                            <Icon name="UserCheck" size={13} />
                            <span>Unban / Allow Access</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: CONSOLE STATS & INSPECTOR */}
      {activeTab === 'CONSOLE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Metadata counts */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm animate-fade-in">
              <h3 className="font-bold text-slate-800 text-sm mb-4 font-display">Offline DB Footprint</h3>
              
              <div className="space-y-3 font-medium text-xs text-slate-650">
                <div className="flex justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <span>Subjects Loaded:</span>
                  <span className="font-bold text-slate-900 font-mono">{subjects.length}</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <span>Chapters Configured:</span>
                  <span className="font-bold text-slate-900 font-mono">{chapters.length}</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <span>Multiple Choice (MCQs):</span>
                  <span className="font-bold text-slate-900 font-mono">{mcqs.length}</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <span>Long Answer Units (LAQs):</span>
                  <span className="font-bold text-slate-950 font-mono">{laqs.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl">
              <h4 className="text-blue-950 font-bold text-sm mb-1.5 flex items-center gap-1.5 font-display">
                <Icon name="Lightbulb" size={16} className="text-blue-600" />
                <span>Admin Cheat Tip</span>
              </h4>
              <p className="text-xs text-blue-800 leading-relaxed font-sans font-medium">
                Bengali font rendering is natively supported! Feel free to copy and paste Class 10 questions in Bengali from study guides. Write matching UI labels/descriptions in English.
              </p>
            </div>

            {settings ? (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
                <h3 className="font-bold text-slate-850 text-sm flex items-center gap-1.5 font-display border-b border-slate-100 pb-2">
                  <Icon name="Settings" size={16} className="text-blue-600 animate-spin-slow" />
                  <span>Global App Settings</span>
                </h3>

                {/* 1. Timer Switch */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Quiz Timer Enabled</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, isTimerEnabled: !settings.isTimerEnabled })}
                      className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-250 cursor-pointer ${
                        settings.isTimerEnabled ? 'bg-blue-600' : 'bg-slate-350'
                      }`}
                    >
                      <div className={`w-4.5 h-4.5 rounded-full bg-white shadow-sm transform transition duration-250 ${
                        settings.isTimerEnabled ? 'translate-x-4.5 animate-pulse' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400">Forces students to select solutions under strict countdown boundary conditions.</p>
                </div>

                {/* 2. Timer Slider */}
                {settings.isTimerEnabled && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-700">Timer Limit:</span>
                      <span className="font-bold text-blue-600 font-mono">{settings.timerDuration} seconds</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="120"
                      step="5"
                      value={settings.timerDuration}
                      onChange={(e) => onUpdateSettings && onUpdateSettings({ ...settings, timerDuration: parseInt(e.target.value, 10) })}
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>
                )}

                {/* 3. Database Wipe option */}
                {onResetApp && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="font-semibold text-rose-600 block">Maintenance & Reset:</span>
                    <button
                      onClick={() => {
                        if (window.confirm("Restore offline study database? This deletes all custom items immediately and resets stats!")) {
                          onResetApp();
                          triggerNotify("Application database reset successfully!");
                        }
                      }}
                      className="w-full py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold rounded-lg tracking-wider transition text-[10px] font-mono cursor-pointer"
                    >
                      RESET OFFLINE DATABASE
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* List Reviewer Table */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Added MCQs List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-slate-800 text-sm mb-3 font-display">Manage Multiple Choice Questions ({mcqs.length})</h3>
              
              <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1.5">
                {mcqs.map((m) => (
                  <div key={m.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-100 font-bold font-mono text-[9px] mb-1 uppercase">
                        MCQ • {subjects.find(s=>s.id===m.subjectId)?.name.split(' (')[0] || m.subjectId}
                      </span>
                      <p className="font-semibold text-slate-800 font-sans leading-relaxed">{m.question}</p>
                    </div>
                    <button
                      onClick={() => onRemoveMCQ(m.id)}
                      className="p-1 px-1.5 bg-white text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-100 rounded transition cursor-pointer font-mono font-bold text-[10px]"
                    >
                      DELETE
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Added LAQs List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-slate-800 text-sm mb-3 font-display">Manage Long Answer Suggestions ({laqs.length})</h3>
              
              <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1.5">
                {laqs.map((l) => (
                  <div key={l.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-105 font-bold font-mono text-[9px] mb-1 uppercase">
                        LAQ • {subjects.find(s=>s.id===l.subjectId)?.name.split(' (')[0] || l.subjectId}
                      </span>
                      <p className="font-semibold text-slate-800 font-sans leading-relaxed">{l.question}</p>
                    </div>
                    <button
                      onClick={() => onRemoveLAQ(l.id)}
                      className="p-1 px-1.5 bg-white text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-100 rounded transition cursor-pointer font-mono font-bold text-[10px]"
                    >
                      DELETE
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB: AI QUESTION GENERATOR & TEXT DISTRIBUTOR */}
      {activeTab === 'TEXT_DISTRIBUTOR' && (
        <div className="space-y-6">
          {/* Sub-tab Navigation */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setAiGenSubTab('GENERATOR')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                aiGenSubTab === 'GENERATOR'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon name="Sparkles" size={15} />
              <span>🤖 Target AI Question Generator</span>
            </button>

            <button
              type="button"
              onClick={() => setAiGenSubTab('FILE_PARSER')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                aiGenSubTab === 'FILE_PARSER'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon name="UploadCloud" size={15} />
              <span>📄 Scan PDF / Photo & Raw Text Parser</span>
            </button>
          </div>

          {/* SUB-TAB 1: TARGET AI QUESTION GENERATOR */}
          {aiGenSubTab === 'GENERATOR' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 text-[9px] font-black tracking-widest uppercase rounded">Multi-Source AI Engine</span>
                      <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black tracking-widest uppercase rounded">WBBSE Board Taxonomy</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-850 flex items-center gap-2 font-display">
                      <Icon name="Sparkles" className="text-blue-600" size={20} />
                      <span>AI Suggestive Question Generator</span>
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed font-sans mt-0.5">
                      Configure target parameters to generate highly accurate, high-yield suggestive questions synthesized from Previous Years' Board Questions (PYQs), standard Test Papers, and prominent Question Banks.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleGenerateAiQuestions} className="space-y-6">
                  {/* Grid 1: Exam Year, Subject, Chapter */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Target Exam Year Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="Calendar" size={14} className="text-blue-600" />
                        <span>Target Exam Year *</span>
                      </label>
                      <select
                        value={genExamYear}
                        onChange={(e) => setGenExamYear(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                      >
                        <option value="Madhyamik 2027">Madhyamik 2027 (WBBSE Board)</option>
                        <option value="Madhyamik 2028">Madhyamik 2028 (WBBSE Board)</option>
                        <option value="Madhyamik 2029">Madhyamik 2029 (WBBSE Board)</option>
                        <option value="Madhyamik 2030">Madhyamik 2030 (WBBSE Board)</option>
                        <option value="Madhyamik 2031">Madhyamik 2031 (WBBSE Board)</option>
                        <option value="Madhyamik 2032">Madhyamik 2032 (WBBSE Board)</option>
                        <option value="Higher Secondary 2027">Higher Secondary (HS) 2027</option>
                      </select>
                    </div>

                    {/* Subject Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="BookOpen" size={14} className="text-indigo-600" />
                        <span>Select Subject *</span>
                      </label>
                      <select
                        value={genSubjectId}
                        onChange={(e) => setGenSubjectId(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      >
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Chapter Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="Layers" size={14} className="text-violet-600" />
                        <span>Select Chapter / Topic *</span>
                      </label>
                      <select
                        value={genChapterId}
                        onChange={(e) => setGenChapterId(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition"
                      >
                        {chapters.filter(c => c.subjectId === genSubjectId).map(c => (
                          <option key={c.id} value={c.id}>{c.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Grid 2: Question Type, Target Batch, Num Questions, Marks */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 pt-2">
                    {/* Question Type */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="HelpCircle" size={14} className="text-amber-600" />
                        <span>Question Type *</span>
                      </label>
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => handleQuestionTypeChange('SAQ')}
                          className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition ${
                            genQuestionType === 'SAQ'
                              ? 'bg-white text-amber-800 shadow text-center'
                              : 'text-slate-500 hover:text-slate-800 text-center'
                          }`}
                        >
                          Short (SAQ)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuestionTypeChange('LAQ')}
                          className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition ${
                            genQuestionType === 'LAQ'
                              ? 'bg-white text-blue-800 shadow text-center'
                              : 'text-slate-500 hover:text-slate-800 text-center'
                          }`}
                        >
                          Long (LAQ)
                        </button>
                      </div>
                    </div>

                    {/* Target Batch Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="Zap" size={14} className="text-emerald-600" />
                        <span>Target Batch *</span>
                      </label>
                      <select
                        value={genBatchType}
                        onChange={(e) => setGenBatchType(e.target.value as any)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                      >
                        <option value="Fasttrack SAQ Batch">Fasttrack SAQ Batch (Quiz)</option>
                        <option value="Fasttrack LAQ Batch">Fasttrack LAQ Batch (Long Papers)</option>
                      </select>
                    </div>

                    {/* Number of Questions */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="Hash" size={14} className="text-rose-600" />
                        <span>Number of Questions *</span>
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={genNumQuestions}
                        onChange={(e) => setGenNumQuestions(Math.min(20, Math.max(1, parseInt(e.target.value) || 1)))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition"
                      />
                    </div>

                    {/* Marks Weightage */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
                        <Icon name="Award" size={14} className="text-purple-600" />
                        <span>Mark Weightage *</span>
                      </label>
                      <select
                        value={genMarksWeightage}
                        onChange={(e) => setGenMarksWeightage(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                      >
                        {genQuestionType === 'SAQ' ? (
                          <>
                            <option value="1 Mark">1 Mark (Objective MCQ)</option>
                            <option value="1-2 Marks">1-2 Marks (Short Objective)</option>
                            <option value="2 Marks">2 Marks (Short Concept)</option>
                          </>
                        ) : (
                          <>
                            <option value="3 Marks">3 Marks (Descriptive Paragraph)</option>
                            <option value="3-5 Marks">3-5 Marks (Standard Board LAQ)</option>
                            <option value="5 Marks">5 Marks (Long Answer Paper)</option>
                            <option value="8 Marks">8 Marks (Comprehensive Essay)</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Multi-Source AI Intelligence Selector Panel */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon name="Database" size={16} className="text-blue-600" />
                        <h4 className="text-xs font-extrabold text-slate-800 font-mono uppercase tracking-wider">
                          Multi-Source AI Intelligence Layers
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-mono">
                        {genSources.length} / 3 Sourcing Layers Active
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Layer 1 */}
                      <label
                        onClick={() => handleToggleSource("Previous Years' Board Questions (PYQs 2015-2025)")}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                          genSources.includes("Previous Years' Board Questions (PYQs 2015-2025)")
                            ? 'bg-white border-blue-400 shadow-xs'
                            : 'bg-slate-100/60 border-slate-200 opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={genSources.includes("Previous Years' Board Questions (PYQs 2015-2025)")}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800 font-display">📜 Board PYQs (2015-2025)</p>
                          <p className="text-[10px] text-slate-500 leading-tight">Authentic past official WBBSE board questions & trends.</p>
                        </div>
                      </label>

                      {/* Layer 2 */}
                      <label
                        onClick={() => handleToggleSource("ABTA & WBHA Test Papers")}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                          genSources.includes("ABTA & WBHA Test Papers")
                            ? 'bg-white border-indigo-400 shadow-xs'
                            : 'bg-slate-100/60 border-slate-200 opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={genSources.includes("ABTA & WBHA Test Papers")}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800 font-display">📝 ABTA & WBHA Test Papers</p>
                          <p className="text-[10px] text-slate-500 leading-tight">School test paper compilations and WBBSE model sheets.</p>
                        </div>
                      </label>

                      {/* Layer 3 */}
                      <label
                        onClick={() => handleToggleSource("Top Question Banks & Practice Sets")}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                          genSources.includes("Top Question Banks & Practice Sets")
                            ? 'bg-white border-purple-400 shadow-xs'
                            : 'bg-slate-100/60 border-slate-200 opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={genSources.includes("Top Question Banks & Practice Sets")}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800 font-display">📚 Top Question Banks</p>
                          <p className="text-[10px] text-slate-500 leading-tight">Ray & Martin, Chhaya, and high-yield suggestive practice sets.</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isGeneratingAi}
                    className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-350 disabled:to-slate-400 text-white font-extrabold text-sm rounded-xl transition cursor-pointer font-mono tracking-wider shadow-md flex items-center justify-center gap-2 active:scale-98"
                  >
                    {isGeneratingAi ? (
                      <>
                        <div className="animate-spin text-white">
                          <Icon name="RefreshCw" size={16} />
                        </div>
                        <span>SYNTHESIZING BOARD QUESTIONS WITH GEMINI AI...</span>
                      </>
                    ) : (
                      <>
                        <Icon name="Sparkles" size={18} />
                        <span>⚡ GENERATE HIGH-YIELD AI QUESTIONS</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Progress bar loader */}
                {isGeneratingAi && (
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-3.5 animate-pulse">
                    <div className="animate-spin text-blue-600 shrink-0">
                      <Icon name="RefreshCw" size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-blue-800 uppercase tracking-wider font-mono">Multi-Source AI Engine Active</p>
                      <p className="text-[11px] text-blue-700 font-medium mt-0.5">{aiGenProgress}</p>
                    </div>
                  </div>
                )}

                {/* Error Banner */}
                {aiGenError && (
                  <div className={`p-4 border text-xs rounded-xl flex items-start gap-3 shadow-sm ${
                    aiGenError.includes('UNAUTHENTICATED') || aiGenError.includes('Settings > Secrets') || aiGenError.includes('Gemini API Key')
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-rose-50 border-rose-100 text-rose-800'
                  }`}>
                    <Icon 
                      name={aiGenError.includes('Settings > Secrets') || aiGenError.includes('Gemini API Key') ? "KeyRound" : "AlertCircle"} 
                      className={aiGenError.includes('Settings > Secrets') || aiGenError.includes('Gemini API Key') ? "text-amber-600 shrink-0 mt-0.5" : "text-rose-500 shrink-0 mt-0.5"} 
                      size={18} 
                    />
                    <div className="space-y-1">
                      <p className="font-bold text-xs uppercase tracking-wide font-mono">
                        {aiGenError.includes('Settings > Secrets') || aiGenError.includes('Gemini API Key')
                          ? "Gemini API Key Notice"
                          : "AI Generator Status"}
                      </p>
                      <p className="font-medium leading-relaxed">{aiGenError}</p>
                      {(aiGenError.includes('Settings > Secrets') || aiGenError.includes('Gemini API Key')) && (
                        <div className="pt-1">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-200/60 text-amber-950 font-semibold text-[11px]">
                            ⚙️ To activate live Gemini AI synthesis, update GEMINI_API_KEY in Settings &gt; Secrets
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* DRAFT REVIEW & PUBLISHING LIST */}
              {(generatedMcqs.length > 0 || generatedLaqs.length > 0) && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded font-mono uppercase">
                          Review Ready
                        </span>
                        <span className="text-[9px] bg-blue-100 text-blue-800 font-extrabold px-2 py-0.5 rounded font-mono uppercase">
                          Target: {genExamYear}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-slate-850 font-display">
                        Admin Review List ({generatedMcqs.length + generatedLaqs.length} AI Questions Generated)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Review individual questions below. You can delete any unwanted items before publishing directly to the Student Portal under <strong className="text-slate-800">{getSubjectName(genSubjectId).split(' (')[0]}</strong> → <strong className="text-slate-800">{getChapterName(genChapterId)}</strong> → <strong className="text-blue-600">{genBatchType}</strong>.
                      </p>
                    </div>

                    <button
                      onClick={handlePublishGeneratedQuestions}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-98 shrink-0"
                    >
                      <Icon name="Send" size={16} />
                      <span>SUBMIT / PUBLISH TO STUDENT PORTAL</span>
                    </button>
                  </div>

                  {/* GENERATED MCQ REVIEW ITEMS */}
                  {generatedMcqs.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                        <h5 className="text-xs font-bold text-slate-700 font-mono uppercase tracking-wider">
                          Short Questions (SAQs / MCQs) — {generatedMcqs.length} Items
                        </h5>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        {generatedMcqs.map((m, idx) => (
                          <div key={idx} className="p-5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs space-y-3 text-left relative group">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[9px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  {m.examYear}
                                </span>
                                <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  {m.batchType}
                                </span>
                                <span className="text-[9px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  Weightage: {m.marks} Marks
                                </span>
                                {m.sourceTag && (
                                  <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold font-mono">
                                    💡 {m.sourceTag}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleDeleteGeneratedMcq(idx)}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <Icon name="Trash2" size={12} />
                                <span>Delete Question</span>
                              </button>
                            </div>

                            <p className="font-bold text-slate-850 text-sm font-display leading-relaxed">
                              {idx + 1}. {m.question}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {m.options.map((opt: string, oIdx: number) => (
                                <div
                                  key={oIdx}
                                  className={`p-2.5 rounded-lg border text-xs transition ${
                                    m.correctAnswerIndex === oIdx
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-black'
                                      : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <span className="font-bold font-mono mr-1.5">{String.fromCharCode(65 + oIdx)})</span>
                                  {opt}
                                </div>
                              ))}
                            </div>

                            {m.explanation && (
                              <div className="p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-[11px] text-blue-900 font-medium">
                                <span className="font-bold font-mono">High-Yield Explanation:</span> {m.explanation}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* GENERATED LAQ REVIEW ITEMS */}
                  {generatedLaqs.length > 0 && (
                    <div className="space-y-4 pt-4 border-t border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                        <h5 className="text-xs font-bold text-slate-700 font-mono uppercase tracking-wider">
                          Long Answer Questions (LAQs) — {generatedLaqs.length} Items
                        </h5>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        {generatedLaqs.map((l, idx) => (
                          <div key={idx} className="p-5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs space-y-3 text-left relative group">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[9px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  {l.examYear}
                                </span>
                                <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  {l.batchType}
                                </span>
                                <span className="text-[9px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-extrabold font-mono uppercase">
                                  Weightage: {l.marks} Marks
                                </span>
                                {l.sourceTag && (
                                  <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold font-mono">
                                    💡 {l.sourceTag}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleDeleteGeneratedLaq(idx)}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <Icon name="Trash2" size={12} />
                                <span>Delete Question</span>
                              </button>
                            </div>

                            <p className="font-bold text-slate-850 text-sm font-display leading-relaxed">
                              {idx + 1}. {l.question}
                            </p>

                            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
                              <span className="text-[10px] font-extrabold text-indigo-700 font-mono uppercase tracking-wider block">
                                Key Recall Anchors
                              </span>
                              <ul className="list-disc list-inside space-y-1 text-slate-700 text-xs font-sans">
                                {l.keyPoints.map((pt: string, pIdx: number) => (
                                  <li key={pIdx}>{pt}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-3 bg-blue-50/40 border border-blue-100 rounded-xl space-y-1">
                              <span className="text-[10px] font-extrabold text-blue-800 font-mono uppercase tracking-wider block">
                                High-Scoring Model Sample Answer
                              </span>
                              <p className="text-slate-800 font-semibold leading-relaxed font-sans text-xs">
                                {l.sampleAnswer}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Action Bar */}
                  <div className="pt-4 border-t border-slate-200 flex justify-end">
                    <button
                      onClick={handlePublishGeneratedQuestions}
                      className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition cursor-pointer font-mono tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-98"
                    >
                      <Icon name="Send" size={18} />
                      <span>SUBMIT / PUBLISH ALL TO STUDENT PORTAL</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: FILE & TEXT AUTO-DISTRIBUTOR PARSER */}
          {aiGenSubTab === 'FILE_PARSER' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="px-2.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black tracking-widest uppercase rounded">AI Engine</div>
                  <h3 className="text-base font-bold text-slate-850 flex items-center gap-2 font-display">
                    <Icon name="UploadCloud" className="text-blue-600" size={18} />
                    <span>AI Question Auto-Distributor (Files & Text)</span>
                  </h3>
                </div>
                
                <p className="text-xs text-slate-450 leading-relaxed font-sans">
                  Provide PDF question papers, exam photo screenshots, or paste raw textbook exercise strings in Bengali. Our backend Gemini model will segment individual items, generate model keys/explanations, and classify them to correct Board subjects/chapters.
                </p>

                {/* Dual Importer Side by Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  
                  {/* Option A: PDF & Photo Extractor */}
                  <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 flex flex-col justify-between">
                    <div className="space-y-1.5 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px]">A</div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide font-mono">Scan PDF or Photo Sheet</h4>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Upload an exam PDF paper, textbook photo, or mock test screenshot in Bengali. Our Gemini parser will extract and auto-classify all questions.
                      </p>
                    </div>

                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3 relative overflow-hidden bg-white h-44 ${
                        dragActive ? 'border-blue-500 bg-blue-50/20' : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/30'
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="application/pdf,image/*,text/*"
                        className="hidden"
                      />
                      
                      <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                        <Icon name="UploadCloud" size={20} />
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-700">Drag & Drop or click to browse</p>
                        <p className="text-[9px] text-slate-400 font-medium">Supports PDF, JPG, PNG (Max 15MB)</p>
                      </div>
                    </div>
                  </div>

                  {/* Option B: Paste Raw Text Lines */}
                  <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 flex flex-col justify-between">
                    <div className="space-y-1.5 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[11px]">B</div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide font-mono">Paste Raw Text Lines</h4>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Instantly copy questions from any online web source, WhatsApp, typed documents, or custom text templates and distribute them automatically.
                      </p>
                    </div>

                    <form onSubmit={handleTextDistributeSubmit} className="space-y-3">
                      <textarea
                        required
                        placeholder="Example paste:
1. কোন হরমোন উদ্ভিদের অমরত্ব রক্ষা করে? (A) অক্সিন (B) জিব্বেরেলিন (C) কাইনিন (D) ইথিলিন
2. বায়ুমণ্ডলের কোন স্তরে ঘূর্ণবাত দেখতে পাওয়া যায়?"
                        value={distributeText}
                        onChange={(e) => setDistributeText(e.target.value)}
                        className="w-full h-24 p-3 bg-white border border-slate-200 rounded-xl text-xs font-sans text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-400 transition"
                      />

                      <button
                        type="submit"
                        disabled={isProcessing || !distributeText.trim()}
                        className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-350 text-white font-bold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider flex items-center justify-center gap-2"
                      >
                        {isProcessing ? (
                          <>
                            <div className="animate-spin text-white">
                              <Icon name="RefreshCw" size={12} />
                            </div>
                            <span>PARSING TEXT...</span>
                          </>
                        ) : (
                          <>
                            <Icon name="Play" size={12} />
                            <span>DISTRIBUTE TEXT QUESTIONS</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                </div>

                {/* Real-time Loader animation */}
                {isProcessing && (
                  <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-105/30 rounded-xl flex items-center gap-4 animate-pulse">
                    <div className="animate-spin text-blue-600 shrink-0">
                      <Icon name="RefreshCw" size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-blue-800 uppercase tracking-wider font-mono">Gemini AI Distributing</p>
                      <p className="text-[11px] text-indigo-700 font-medium mt-0.5">{distributeProgress}</p>
                    </div>
                  </div>
                )}

                {/* Verification errors */}
                {distributeError && (
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs rounded-xl flex items-start gap-2.5">
                    <Icon name="AlertCircle" className="text-rose-500 shrink-0 mt-0.5" size={16} />
                    <div className="space-y-0.5">
                      <p className="font-bold">Extraction Error</p>
                      <p className="font-medium leading-relaxed">{distributeError}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* DRAFT REVIEW CONTAINER FOR FILE PARSER */}
              {(extractedMcqs.length > 0 || extractedLaqs.length > 0) && (
                <div className="bg-slate-55 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 font-display">Intermediary AI Classifications Draft</h4>
                      <p className="text-[11px] text-slate-400">Class 10 Taxonomy Map. Adjust subject/chapter categorizations before completing database storage.</p>
                    </div>

                    <button
                      onClick={handleCommitDistributedQuestions}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider flex items-center gap-1.5 shadow-md active:scale-98"
                    >
                      <Icon name="Check" size={14} />
                      <span>SAVE & DISTRIBUTE ALL TO SYSTEM</span>
                    </button>
                  </div>

                  {/* MCQ Draft List */}
                  {extractedMcqs.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        <h5 className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">Multiple Choice Questions ({extractedMcqs.length})</h5>
                      </div>
                      
                      <div className="grid grid-cols-1 gap-3">
                        {extractedMcqs.map((m, idx) => (
                          <div key={idx} className="p-4 bg-white border border-slate-200 rounded-xl text-xs space-y-2 text-left shadow-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold uppercase font-mono">{getSubjectName(m.subjectId).split(' (')[0]}</span>
                                <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[150px]">{getChapterName(m.chapterId)}</span>
                              </div>
                              
                              {/* Fine-tune selectors */}
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[8px] font-bold text-slate-400 font-mono uppercase">Fine-Tune Placement:</span>
                                <select
                                  value={m.subjectId}
                                  onChange={(e) => handleUpdateDraftMcqSubject(idx, e.target.value)}
                                  className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[85px]"
                                >
                                  {subjects.map(s => (
                                    <option key={s.id} value={s.id}>{s.name.split(' (')[0]}</option>
                                  ))}
                                </select>
                                <select
                                  value={m.chapterId}
                                  onChange={(e) => handleUpdateDraftMcqChapter(idx, e.target.value)}
                                  className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[130px]"
                                >
                                  {chapters.filter(c => c.subjectId === m.subjectId).map(c => (
                                    <option key={c.id} value={c.id}>{c.title}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <p className="font-bold text-slate-800 font-display">{idx + 1}. {m.question}</p>
                            
                            <div className="grid grid-cols-2 gap-2 pl-2 border-l border-slate-100">
                              {m.options.map((opt, oIdx) => (
                                <div 
                                  key={oIdx} 
                                  className={`p-2 rounded-lg border text-[11px] font-sans transition ${
                                    m.correctAnswerIndex === oIdx 
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-black' 
                                      : 'bg-slate-50/50 border-slate-100 text-slate-500'
                                  }`}
                                >
                                  <span className="font-bold font-mono mr-1">{String.fromCharCode(65 + oIdx)})</span> {opt}
                                </div>
                              ))}
                            </div>

                            {m.explanation && (
                              <p className="text-[10px] text-slate-400 font-medium pl-2 italic">
                                💡 Explanation: {m.explanation}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LAQ Draft List */}
                  {extractedLaqs.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                        <h5 className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider font-mono">Long Answer Suggestions ({extractedLaqs.length})</h5>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {extractedLaqs.map((l, idx) => (
                          <div key={idx} className="p-4 bg-white border border-slate-200 rounded-xl text-xs space-y-2 text-left shadow-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold uppercase font-mono">{getSubjectName(l.subjectId).split(' (')[0]}</span>
                                <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[150px]">{getChapterName(l.chapterId)}</span>
                              </div>

                              {/* Fine-tune selectors */}
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[8px] font-bold text-slate-400 font-mono uppercase">Fine-Tune Placement:</span>
                                <select
                                  value={l.subjectId}
                                  onChange={(e) => handleUpdateDraftLaqSubject(idx, e.target.value)}
                                  className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[85px]"
                                >
                                  {subjects.map(s => (
                                    <option key={s.id} value={s.id}>{s.name.split(' (')[0]}</option>
                                  ))}
                                </select>
                                <select
                                  value={l.chapterId}
                                  onChange={(e) => handleUpdateDraftLaqChapter(idx, e.target.value)}
                                  className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[130px]"
                                >
                                  {chapters.filter(c => c.subjectId === l.subjectId).map(c => (
                                    <option key={c.id} value={c.id}>{c.title}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <p className="font-bold text-slate-800 font-display">{idx + 1}. {l.question}</p>
                            
                            <div className="p-3 bg-slate-50 rounded-lg space-y-2">
                              <span className="text-[9px] font-bold text-indigo-700 font-mono uppercase tracking-wider block">Key Learning Anchors</span>
                              <ul className="list-disc list-inside space-y-1 text-slate-600 italic">
                                {l.keyPoints.map((pt, pIdx) => (
                                  <li key={pIdx}>{pt}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-3 bg-blue-50/20 border border-blue-50 rounded-lg space-y-1">
                              <span className="text-[9px] font-bold text-slate-400 font-mono uppercase tracking-wider block">Sample high-scoring answer</span>
                              <p className="text-slate-700 font-semibold leading-relaxed font-sans">{l.sampleAnswer}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADD MOCK QUESTIONS */}
      {activeTab === 'ADD_QUESTION' && (
        <div className="bg-white rounded-2xl border border-slate-205 p-6 sm:p-8 shadow-sm">
          
          {/* Practice Type select */}
          <div className="flex gap-4 border-b border-slate-200 pb-4 mb-6">
            <button
               onClick={() => setAddType('MCQ')}
               className={`pb-2.5 border-b-2 font-bold text-xs cursor-pointer transition font-mono tracking-wider ${
                 addType === 'MCQ' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-500'
               }`}
            >
              MCQ PRACTICE BATCH
            </button>
            <button
               onClick={() => setAddType('LAQ')}
               className={`pb-2.5 border-b-2 font-bold text-xs cursor-pointer transition font-mono tracking-wider ${
                 addType === 'LAQ' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-500'
               }`}
            >
              STUDY/LAQ LONG ANSWERS
            </button>
          </div>

          <form onSubmit={handleCreateQuestion} className="space-y-5">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Subject selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Subject</label>
                <select
                  value={qSubId}
                  onChange={(e) => {
                    setQSubId(e.target.value);
                    // Preselect first chapter of new subject
                    const firstChap = chapters.find(c => c.subjectId === e.target.value);
                    setQChapId(firstChap ? firstChap.id : '');
                  }}
                  className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-705 font-medium font-mono"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Chapter selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Chapter</label>
                <select
                  value={qChapId}
                  onChange={(e) => setQChapId(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-705 font-medium font-mono"
                >
                  <option value="">-- Choose Chapter --</option>
                  {currentFormChapters.map(c => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
                {currentFormChapters.length === 0 && (
                  <p className="text-[10px] text-amber-600 font-mono">⚠️ No chapters found in this subject. Create one in the "Structure Setup" tab first.</p>
                )}
              </div>
            </div>

            {/* Question Text in Bengali */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                Question Text <span className="text-[10px] text-blue-500 lowercase">(Must be Bengali for mock practices)</span>
              </label>
              <textarea
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="উদাহরণ: বায়ুমণ্ডলের কোন স্তরে ঘূর্ণবাত দেখতে পাওয়া যায়?"
                className="w-full p-3 border border-slate-205 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 h-24 font-sans font-medium"
              />
            </div>

            {/* MCQ OPTION FIELDS */}
            {addType === 'MCQ' ? (
              <div className="space-y-4 pt-3 border-t border-slate-200">
                <h4 className="text-xs font-black uppercase text-slate-400 font-mono">Multiple Choice Options (Bengali)</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {options.map((opt, oIdx) => (
                    <div key={oIdx} className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 font-mono">Option {String.fromCharCode(65 + oIdx)}</label>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(oIdx, e.target.value)}
                        placeholder={`বিকল্প ${String.fromCharCode(65 + oIdx)}`}
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-semibold"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                  {/* Correct Option index */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Correct Option</label>
                    <select
                      value={correctIdx}
                      onChange={(e) => setCorrectIdx(parseInt(e.target.value, 10))}
                      className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>

                  {/* MCQ Explanations */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">Answer Explanation (Optional)</label>
                    <input
                      type="text"
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="কারণসহ ব্যাখ্যা (In Bengali or English)"
                      className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-medium"
                    />
                  </div>
                </div>

              </div>
            ) : (
              // LAQ SPECIFICS
              <div className="space-y-4 pt-3 border-t border-slate-200">
                <h4 className="text-xs font-black uppercase text-slate-400 font-mono">LAQ Grading structures (Bengali)</h4>

                {/* Key Memory points */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-405 font-mono">
                    Key Memory Points <span className="text-[10px] text-slate-400 font-sans">(Put one key concept per line to help student recall)</span>
                  </label>
                  <textarea
                    value={keyPointsInput}
                    onChange={(e) => setKeyPointsInput(e.target.value)}
                    placeholder="পয়েন্ট ১: ভূমিরূপ সৃষ্টি&#10;পয়েন্ট ২: জলধারা মিলন&#10;পয়েন্ট ৩: নুড়ির সঞ্চয়"
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 h-28 font-sans font-medium"
                  />
                </div>

                {/* Full Sample Answer */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-405 font-mono">Sample Full Answer Model</label>
                  <textarea
                    required={addType === 'LAQ'}
                    value={sampleAnswer}
                    onChange={(e) => setSampleAnswer(e.target.value)}
                    placeholder="সম্পূর্ণ বিবরণ এবং উত্তরপত্র এখানে লিখুন যা ছাত্র-ছাত্রীরা রিভিশন দেবে..."
                    className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 h-40 font-sans font-medium"
                  />
                </div>
              </div>
            )}

            {/* Submission */}
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition cursor-pointer font-mono tracking-wider text-xs"
            >
              ADD QUESTION TO DATABASE
            </button>
          </form>

        </div>
      )}

      {/* TAB 3: STRUCTURE SETUP (SUBJECT / CHAPTER) */}
      {activeTab === 'ADD_STRUCTURE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* CREATE SUBJECT */}
          <div className="bg-white rounded-2xl border border-slate-205 p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="font-bold text-slate-850 text-sm border-b border-slate-100 pb-2 flex items-center gap-2 font-display">
                <Icon name="GraduationCap" className="text-blue-600" size={18} />
                <span>Initialize New Subject Category</span>
              </h3>

              <form onSubmit={handleCreateSubject} className="space-y-4 font-mono text-xs">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject Name</label>
                  <input
                    type="text"
                    required
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="e.g. Life Science (জীবন বিজ্ঞান)"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-semibold text-slate-705"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dashboard Icon representation</label>
                  <select
                    value={subIcon}
                    onChange={(e) => setSubIcon(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-medium"
                  >
                    <option value="Compass">Compass (Geography)</option>
                    <option value="History">Hourglass / Clock (History)</option>
                    <option value="Zap">Lighting Bolt (Physical Science)</option>
                    <option value="HeartPulse">Heartbeat pulse (Life Science)</option>
                    <option value="Calculator">Calculator (Mathematics)</option>
                    <option value="BookOpen">Book Open (General Humanities)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Short description details</label>
                  <input
                    type="text"
                    value={subDesc}
                    onChange={(e) => setSubDesc(e.target.value)}
                    placeholder="e.g. Control & Coordination, Cell structures mock tests"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-medium"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider"
                >
                  CREATE SUBJECT CATEGORY
                </button>
              </form>
            </div>
          </div>

          {/* CREATE CHAPTER UNDER SUBJECT */}
          <div className="bg-white rounded-2xl border border-slate-205 p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="font-bold text-slate-850 text-sm border-b border-slate-100 pb-2 flex items-center gap-2 font-display">
                <Icon name="BookOpen" className="text-blue-600" size={18} />
                <span>Initialize Chapter under Subject</span>
              </h3>

              <form onSubmit={handleCreateChapter} className="space-y-4 font-mono text-xs">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Parent Subject</label>
                  <select
                    value={chapSubId}
                    onChange={(e) => setChapSubId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-medium"
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chapter Title (In Bengali)</label>
                  <input
                    type="text"
                    required
                    value={chapTitle}
                    onChange={(e) => setChapTitle(e.target.value)}
                    placeholder="e.g. গ্যাসের আচরণ (Behavior of Gases)"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-semibold text-slate-705"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Short curriculum index description</label>
                  <input
                    type="text"
                    value={chapDesc}
                    onChange={(e) => setChapDesc(e.target.value)}
                    placeholder="e.g. Boyle's law, gaseous pressure theories"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-medium"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider"
                >
                  CREATE CHAPTER SETUP
                </button>
              </form>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
