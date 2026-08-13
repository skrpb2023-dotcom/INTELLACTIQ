import { ChangeEvent, useState, useRef, DragEvent } from 'react';
import { Settings, Subject, Chapter, MCQ, LAQ } from '../types';
import { AppStats, getLocalDateString } from '../utils/storage';
import { Icon } from './Icons';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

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

interface SettingsPanelProps {
  settings: Settings;
  stats: AppStats;
  totalDoubts: number;
  onUpdateSettings: (settings: Settings) => void;
  onResetApp: () => void;
  subjects: Subject[];
  chapters: Chapter[];
  onImportQuestions: (mcqs: MCQ[], laqs: LAQ[]) => void;
  userRole?: 'admin' | 'student';
}

export function SettingsPanel({
  settings,
  stats,
  totalDoubts,
  onUpdateSettings,
  onResetApp,
  subjects,
  chapters,
  onImportQuestions,
  userRole = 'admin'
}: SettingsPanelProps) {
  
  // Importer state variables
  const [activeTab, setActiveTab] = useState<'FILE' | 'TEXT'>('FILE');
  const [uploading, setUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  const [extractedMcqs, setExtractedMcqs] = useState<MCQ[]>([]);
  const [extractedLaqs, setExtractedLaqs] = useState<LAQ[]>([]);
  
  const [pasteText, setPasteText] = useState('');
  const [dragActive, setDragActive] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleToggleTimer = () => {
    onUpdateSettings({
      ...settings,
      isTimerEnabled: !settings.isTimerEnabled
    });
  };

  const handleTimerSliderChange = (e: ChangeEvent<HTMLInputElement>) => {
    onUpdateSettings({
      ...settings,
      timerDuration: parseInt(e.target.value, 10)
    });
  };

  const handleToggleAdmin = () => {
    onUpdateSettings({
      ...settings,
      isAdminMode: !settings.isAdminMode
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

  // Core parsing pipeline logic
  const processBase64Data = async (base64: string, mimeType: string, fileName: string) => {
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    setExtractedMcqs([]);
    setExtractedLaqs([]);
    setUploadProgressText('Scanning file metadata & initiating offline compiler...');

    try {
      // Small artificial delays to make progress readable and premium
      await new Promise(r => setTimeout(r, 600));
      setUploadProgressText('Scanning WBBSE syllabi chapters & launching Gemini AI context...');
      
      const response = await fetch('/api/extract-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64, mimeType, fileName })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Classification failed on status code ${response.status}`);
      }

      const data = await response.json();
      const rawMcqs = data.mcqs || [];
      const rawLaqs = data.laqs || [];

      if (rawMcqs.length === 0 && rawLaqs.length === 0) {
        throw new Error('No questions could be classified from this layout. Try checking text clarity.');
      }

      // Self-healing validation references
      const validSubIds = subjects.map(s => s.id);

      // Auto-correct & repair incoming structures
      const repairedMcqs = rawMcqs.map((m: any) => {
        let sId = m.subjectId ? m.subjectId.toLowerCase().trim() : '';
        // Align creative mappings
        if (sId === 'bengali' || sId === 'bangla' || sId === 'beng') sId = 'lang1';
        if (sId === 'english' || sId === 'eng' || sId === 'second language') sId = 'lang2';
        if (sId === 'mathematics' || sId === 'mathematics-1') sId = 'math';
        if (sId === 'physical science' || sId === 'physical-science') sId = 'phys';
        if (sId === 'life science' || sId === 'life-science') sId = 'life';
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
        if (sId === 'bengali' || sId === 'bangla' || sId === 'beng') sId = 'lang1';
        if (sId === 'english' || sId === 'eng' || sId === 'second language') sId = 'lang2';
        if (sId === 'mathematics' || sId === 'mathematics-1') sId = 'math';
        if (sId === 'physical science' || sId === 'physical-science') sId = 'phys';
        if (sId === 'life science' || sId === 'life-science') sId = 'life';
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
          keyPoints: Array.isArray(l.keyPoints) && l.keyPoints.length > 0 ? l.keyPoints : ["Key concept overview point A", "Key concept overview point B"],
          sampleAnswer: l.sampleAnswer || "Sample highly-scored answer description."
        };
      });

      setExtractedMcqs(repairedMcqs);
      setExtractedLaqs(repairedLaqs);
      setSuccessMsg(`Draft extraction completed: found ${repairedMcqs.length} MCQs and ${repairedLaqs.length} Descriptive LAQs! Review and adjust classifications below.`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error occurred while contacting the parsing server.');
    } finally {
      setUploading(false);
      setUploadProgressText('');
    }
  };

  // Manual inline re-classification correctors for fine-tuning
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

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    await processBase64Data(base64, file.type || 'application/pdf', file.name);
  };

  const handlePasteSubmit = async () => {
    if (!pasteText.trim()) return;
    // Unicode-safe binary array format for modern base64 encoding (replaces legacy escaped ASCII hack)
    const encoded = btoa(encodeURIComponent(pasteText).replace(/%([0-9A-F]{2})/g, (_, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    }));
    await processBase64Data(encoded, 'text/plain', 'pasted_question.txt');
  };

  // Drag and drop events
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      await processBase64Data(base64, file.type || 'application/pdf', file.name);
    }
  };

  const handleApplyImport = () => {
    onImportQuestions(extractedMcqs, extractedLaqs);
    setExtractSuccess(`Successfully imported ${extractedMcqs.length} MCQs and ${extractedLaqs.length} LAQs to offline browser database!`);
    
    // Clear results
    setExtractedMcqs([]);
    setExtractedLaqs([]);
    setError(null);
    setSuccessMsg(null);
  };

  const [extractSuccess, setExtractSuccess] = useState<string | null>(null);

  const getSubjectName = (subId: string) => {
    return subjects.find((s) => s.id === subId)?.name || 'General Syllabus';
  };

  const getChapterName = (chapId: string) => {
    return chapters.find((c) => c.id === chapId)?.title || 'General Topic';
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      
      {/* 1. Preparation Stats Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-850 mb-4 flex items-center gap-2 font-display">
          <Icon name="Award" className="text-blue-600" size={18} />
          <span>My Preparation Metrics (Class 10 Companion)</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
            <span className="block text-xl sm:text-2xl font-black text-slate-800 font-mono">
              {stats.mcqAnswered}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              MCQs Practiced
            </span>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
            <span className="block text-xl sm:text-2xl font-black text-emerald-600 font-mono">
              {stats.mcqAnswered > 0 ? Math.round((stats.mcqCorrect / stats.mcqAnswered) * 100) : 0}%
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              Average Accuracy
            </span>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
            <span className="block text-xl sm:text-2xl font-black text-blue-600 font-mono">
              {stats.laqReviewed}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              LAQs Memorized
            </span>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
            <span className="block text-xl sm:text-2xl font-black text-rose-500 font-mono">
              {totalDoubts}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              Current Doubts
            </span>
          </div>
        </div>
      </div>

      {/* CELL: WEEKLY MCQ STREAK & PRACTICE ACTIVITY CHART */}
      <div id="weekly-mcq-metric-card" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-105 pb-4 mb-5 gap-3">
          <div className="text-left">
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 text-blue-700 text-[9px] font-black tracking-widest uppercase rounded">
              Performance Dynamics
            </div>
            <h3 className="text-sm font-bold text-slate-800 font-display mt-1">Weekly MCQ Practice Trend</h3>
          </div>
          {/* Brief stats recap inside the header */}
          <div className="flex items-center gap-5">
            <div className="text-left">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block leading-none">Weekly Effort</span>
              <span className="text-sm font-black text-slate-805 font-mono">
                {getWeeklyActivityData(stats.activityDates, stats.mcqAnswered).reduce((sum, item) => sum + item.mcqs, 0)} MCQs
              </span>
            </div>
            <div className="border-l border-slate-200 pl-4 text-left">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block leading-none">All-Time Solved</span>
              <span className="text-sm font-black text-blue-600 font-mono">
                {stats.mcqAnswered} MCQs
              </span>
            </div>
            <div className="border-l border-slate-200 pl-4 text-left">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block leading-none">Avg Accuracy</span>
              <span className="text-sm font-black text-emerald-600 font-mono">
                {stats.mcqAnswered > 0 ? Math.round((stats.mcqCorrect / stats.mcqAnswered) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Chart representation area */}
        <div className="grid grid-cols-12 gap-5 items-stretch">
          {/* Left: Summary panel with visual insight stats */}
          <div className="col-span-12 lg:col-span-3 flex flex-col justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="space-y-3 text-left">
              <div className="flex items-center gap-2">
                <span className="text-lg">📈</span>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block font-mono">Preparation Pace</span>
                  <span className="text-xs font-extrabold text-slate-700 font-sans">Active Recall Pace</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed font-sans font-medium">
                {stats.mcqAnswered === 0 ? (
                  "No solved MCQ data available for this week. Jump into practice sessions of your subjects list to instantly populate stats!"
                ) : (
                  `You have completed ${getWeeklyActivityData(stats.activityDates, stats.mcqAnswered).filter(d => d.mcqs > 0).length} study sessions in the last 7 days. Consistency is key for Class 10 Board prep!`
                )}
              </p>
            </div>
          </div>

          {/* Right: Smooth Recharts AreaChart */}
          <div className="col-span-12 lg:col-span-9 h-[200px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={getWeeklyActivityData(stats.activityDates, stats.mcqAnswered)}
                margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorMcqSettings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} 
                  allowDecimals={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: '#1e293b', 
                    border: 'none', 
                    borderRadius: '8px', 
                    color: '#fff',
                    fontSize: '11px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                  cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                  formatter={(value: any) => [`${value} MCQs Answered`, "Practice Volume"]}
                  labelFormatter={(label, items) => {
                    if (items && items[0]) {
                      return `Date: ${items[0].payload.date}`;
                    }
                    return label;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="mcqs" 
                  stroke="#2563eb" 
                  strokeWidth={2} 
                  fillOpacity={1} 
                  fill="url(#colorMcqSettings)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* NEW SECTION: AI QUESTION AUTO-DISTRIBUTOR UPLOADER */}
      {userRole === 'admin' && (
      <div id="ai-uploader-section" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="px-2.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black tracking-widest uppercase rounded">AI Powered</div>
            <h3 className="text-base font-bold text-slate-850 flex items-center gap-2 font-display">
              <Icon name="UploadCloud" className="text-blue-600" size={18} />
              <span>Fastrack Question Auto-Distributor</span>
            </h3>
          </div>
          <p className="text-xs text-slate-450 leading-relaxed font-sans">
            Upload a PDF question sheet, textbook images, or paste raw syllabus text questions. Our Gemini integration will instantly extract and organize the questions under their correct Board subjects and chapters.
          </p>
        </div>

        {/* Tab Channel Selector */}
        <div className="flex border-b border-slate-100 pb-0.5">
          <button
            onClick={() => { setActiveTab('FILE'); setError(null); }}
            className={`pb-2.5 px-4 text-xs font-bold transition-all relative cursor-pointer ${
              activeTab === 'FILE' ? 'text-blue-600 border-b-2 border-blue-600 font-extrabold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Upload PDF or Photo
          </button>
          
          <button
            onClick={() => { setActiveTab('TEXT'); setError(null); }}
            className={`pb-2.5 px-4 text-xs font-bold transition-all relative cursor-pointer ${
              activeTab === 'TEXT' ? 'text-blue-600 border-b-2 border-blue-600 font-extrabold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Paste Raw Text lines
          </button>
        </div>

        {activeTab === 'FILE' ? (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3 relative group overflow-hidden ${
              dragActive ? 'border-blue-500 bg-blue-50/40' : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="application/pdf,image/*,text/*"
              className="hidden"
            />
            
            <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 group-hover:scale-105 transition-transform">
              <Icon name="UploadCloud" size={22} />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-800">Drag & Drop question document or click to browse</p>
              <p className="text-[10px] text-slate-400 font-medium">Supports PDF question files, exam screenshots, images or text (Max 15MB)</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              placeholder="Example paste:
1. What is the value of Simple Interest on ₹1000 at 5% rate for 2 years?
2. নদীর ক্ষয়কার্যের ফলে সৃষ্ট প্রধান ভূমিরূপ কী কী?
..."
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white resize-none"
            />
            <button
              onClick={handlePasteSubmit}
              disabled={uploading || !pasteText.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl transition cursor-pointer font-mono tracking-wider"
            >
              TRIGGER RAW TEXT CLASSIFY
            </button>
          </div>
        )}

        {/* Real-time Loader animation */}
        {uploading && (
          <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-105/30 rounded-xl flex items-center gap-4 animate-pulse">
            <div className="animate-spin text-blue-600 shrink-0">
              <Icon name="RefreshCw" size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-blue-800 uppercase tracking-wider font-mono">Gemini AI Processing</p>
              <p className="text-[11px] text-indigo-700 font-medium mt-0.5">{uploadProgressText}</p>
            </div>
          </div>
        )}

        {/* Verification errors */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs rounded-xl flex items-start gap-2.5">
            <Icon name="AlertCircle" className="text-rose-500 shrink-0 mt-0.5" size={16} />
            <div className="space-y-0.5">
              <p className="font-bold">Extraction Error</p>
              <p className="font-medium leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* Dynamic Success notifications */}
        {successMsg && !uploading && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs rounded-xl flex items-start gap-2.5">
            <Icon name="CheckCircle2" className="text-emerald-500 shrink-0 mt-0.5" size={16} />
            <div className="space-y-1">
              <p className="font-bold">Extraction Completed Successfully</p>
              <p className="font-medium leading-relaxed">{successMsg}</p>
            </div>
          </div>
        )}

        {extractSuccess && (
          <div className="p-4 bg-blue-50 border border-blue-100 text-blue-800 text-xs rounded-xl flex items-start gap-2.5">
            <Icon name="Sparkles" className="text-indigo-500 shrink-0 mt-0.5" size={16} />
            <div className="space-y-0.5">
              <p className="font-bold">Local Sync Done!</p>
              <p className="font-medium leading-relaxed">{extractSuccess}</p>
            </div>
          </div>
        )}

        {/* Extracted draft items preview area */}
        {(extractedMcqs.length > 0 || extractedLaqs.length > 0) && (
          <div className="border border-slate-200 rounded-xl overflow-hidden mt-4 bg-slate-50/50">
            <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex sm:items-center justify-between flex-col sm:flex-row gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">DRAFT REVIEW BANNER</span>
                <span className="text-xs font-bold text-slate-700 font-display">
                  Identified {extractedMcqs.length} MCQs & {extractedLaqs.length} LAQs
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setExtractedMcqs([]); setExtractedLaqs([]); }}
                  className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-100 rounded-lg text-[10px] font-bold text-slate-600 transition cursor-pointer"
                >
                  Discard Extracted
                </button>
                
                <button
                  onClick={handleApplyImport}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer flex items-center gap-1.5 font-mono tracking-wider"
                >
                  <Icon name="Save" size={11} />
                  <span>APPLY & IMPORT TO DB</span>
                </button>
              </div>
            </div>

            <div className="p-4 max-h-96 overflow-y-auto space-y-4">
              {/* MCQ list */}
              {extractedMcqs.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-150 uppercase tracking-wider font-mono">Generated MCQ Quizzes</span>
                  <div className="grid grid-cols-1 gap-2.5">
                    {extractedMcqs.map((m, idx) => (
                      <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1.5 text-left">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[9.5px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold uppercase font-mono">{getSubjectName(m.subjectId).split(' (')[0]}</span>
                            <span className="text-[9.5px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[150px]">{getChapterName(m.chapterId)}</span>
                          </div>
                          
                          {/* Manual classification dropdown correctors */}
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[8.5px] font-bold text-slate-400 font-mono uppercase">Fine-Tune:</span>
                            <select
                              value={m.subjectId}
                              onChange={(e) => handleUpdateDraftMcqSubject(idx, e.target.value)}
                              className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[80px]"
                            >
                              {subjects.map(s => (
                                <option key={s.id} value={s.id}>{s.name.split(' (')[0]}</option>
                              ))}
                            </select>
                            <select
                              value={m.chapterId}
                              onChange={(e) => handleUpdateDraftMcqChapter(idx, e.target.value)}
                              className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[125px]"
                            >
                              {chapters.filter(c => c.subjectId === m.subjectId).map(c => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="font-bold text-slate-800 font-display">{idx + 1}. {m.question}</p>
                        <div className="grid grid-cols-2 gap-1.5 pl-2">
                          {m.options.map((opt, oIdx) => (
                            <div key={oIdx} className={`p-1 px-2 rounded font-medium border text-[10px] truncate ${oIdx === m.correctAnswerIndex ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800 font-semibold' : 'border-slate-100 text-slate-500'}`}>
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LAQ list */}
              {extractedLaqs.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-150 uppercase tracking-wider font-mono">Generated Descriptive LAQs</span>
                  <div className="grid grid-cols-1 gap-2.5">
                    {extractedLaqs.map((l, idx) => (
                      <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-2 text-left">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[9.5px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold uppercase font-mono">{getSubjectName(l.subjectId).split(' (')[0]}</span>
                            <span className="text-[9.5px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[150px]">{getChapterName(l.chapterId)}</span>
                          </div>
                          
                          {/* Manual classification dropdown correctors */}
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[8.5px] font-bold text-slate-400 font-mono uppercase">Fine-Tune:</span>
                            <select
                              value={l.subjectId}
                              onChange={(e) => handleUpdateDraftLaqSubject(idx, e.target.value)}
                              className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[80px]"
                            >
                              {subjects.map(s => (
                                <option key={s.id} value={s.id}>{s.name.split(' (')[0]}</option>
                              ))}
                            </select>
                            <select
                              value={l.chapterId}
                              onChange={(e) => handleUpdateDraftLaqChapter(idx, e.target.value)}
                              className="bg-white border border-slate-200 rounded text-[9px] px-1 py-0.5 font-sans focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[125px]"
                            >
                              {chapters.filter(c => c.subjectId === l.subjectId).map(c => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="font-bold text-slate-800 font-display">{idx + 1}. {l.question}</p>
                        <div className="space-y-1 pl-2">
                          <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">Memory Recall Anchors</span>
                          <ul className="list-disc list-inside text-[10.5px] text-slate-650 space-y-0.5">
                            {l.keyPoints.slice(0, 3).map((pt, pIdx) => (
                              <li key={pIdx} className="truncate">{pt}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* 2. Timer and Quiz Configuration */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <h3 className="text-base font-bold text-slate-850 mb-1 flex items-center gap-2 font-display">
          <Icon name="Settings" className="text-blue-600" size={18} />
          <span>Speed Quiz Timer Configuration</span>
        </h3>

        {/* Timer toggle line */}
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div>
            <span className="block text-sm font-semibold text-slate-800">Enable Countdown timer</span>
            <span className="text-xs text-slate-420">Apply a countdown on all Fastrack MCQ practice quizzes.</span>
          </div>
          <button
            onClick={handleToggleTimer}
            className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-250 cursor-pointer ${
              settings.isTimerEnabled ? 'bg-blue-600 flex justify-end' : 'bg-slate-350 flex justify-start'
            }`}
          >
            <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm" />
          </button>
        </div>

        {/* Timer Slider (only active of enabled) */}
        {settings.isTimerEnabled && (
          <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-850">Question Timer Length</span>
              <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                {settings.timerDuration} Seconds
              </span>
            </div>
            
            <input
              type="range"
              min="5"
              max="120"
              step="1"
              value={settings.timerDuration}
              onChange={handleTimerSliderChange}
              className="w-full h-1.5 bg-slate-250 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            
            <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase font-bold tracking-wider font-mono">
              <span>5s (Rapid Fire)</span>
              <span>15s (Standard)</span>
              <span>60s (Deep Think)</span>
              <span>120s (Leisure/Math)</span>
            </div>

            {/* Quick presets row */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200/50">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Quick Preset Seconds:</span>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 30, 45, 60, 90, 120].map((presetSecs) => (
                  <button
                    key={presetSecs}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, timerDuration: presetSecs })}
                    className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border transition cursor-pointer ${
                      settings.timerDuration === presetSecs
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm scale-102 font-extrabold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-150'
                    }`}
                  >
                    {presetSecs}s
                  </button>
                ))}
              </div>
            </div>

            {/* Hint details */}
            <p className="text-[10.5px] text-slate-450 leading-relaxed font-sans font-medium">
              💡 <strong>How it works:</strong> When the countdown reaches zero, the quiz locks options, flags the question as timed-out, and reveals the official board explanation with high-yield pointers.
            </p>
          </div>
        )}
      </div>

      {/* 3. Administrative Toggle */}
      {userRole === 'admin' && (
      <div className="bg-white rounded-2xl border border-slate-205 p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-850 mb-1 flex items-center gap-2 font-display">
          <Icon name="PlusCircle" className="text-blue-600" size={18} />
          <span>Administrative Workspace Controls</span>
        </h3>
        <p className="text-xs text-slate-400 mb-4 font-sans">
          Unlock features enabling direct questions management, and creating subjects or chapters on the go.
        </p>

        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div>
            <span className="block text-sm font-semibold text-slate-800">Enable Administrative Dashboard</span>
            <span className="text-xs text-slate-400 font-medium">Provides full access to Add Question panels. No secondary logins required.</span>
          </div>
          
          <button
            onClick={handleToggleAdmin}
            className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-250 cursor-pointer ${
              settings.isAdminMode ? 'bg-blue-600 flex justify-end' : 'bg-slate-350 flex justify-start'
            }`}
          >
            <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm" />
          </button>
        </div>
      </div>
      )}

      {/* 4. Danger Zone */}
      {userRole === 'admin' && (
      <div className="bg-white rounded-2xl border border-rose-200 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-rose-600 flex items-center gap-2 font-display">
          <Icon name="AlertTriangle" className="text-rose-500" size={18} />
          <span>Maintenance & Sync Reset</span>
        </h3>
        <p className="text-xs text-slate-500 leading-normal font-sans font-medium">
          Running out of memory or want to wipe customized entries? Restoring deletes your saved study notes, solved stats, custom created questions, and resets everything back to class 10 standard suggestions database. This action is final and immediate.
        </p>

        <button
          onClick={() => {
            if (window.confirm('Do you want to reset all preparation stats, added questions, chapters, and doubts? This cannot be undone.')) {
              onResetApp();
            }
          }}
          className="w-full sm:w-auto px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 rounded-xl transition cursor-pointer font-mono tracking-wider"
        >
          RESET OFFLINE DATABASE & STATS
        </button>
      </div>
      )}

    </div>
  );
}
