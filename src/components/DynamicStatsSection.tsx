import { useState } from 'react';
import { 
  BarChart3, 
  Users, 
  FileText, 
  CheckCircle2, 
  Award, 
  Zap, 
  BookOpen, 
  TrendingUp, 
  Activity, 
  Sparkles,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DynamicStatsSectionProps {
  totalMcqs: number;
  totalLaqs: number;
  totalTestPapers: number;
  totalSubmissions: number;
  evaluatedSubmissions: number;
  activeStudentsCount: number;
  totalSessionsCount: number;
  userMcqsAnswered: number;
  weeklyActivityData: Array<{ day: string; date: string; mcqs: number }>;
  subjectsCount: number;
  chaptersCount: number;
  doubtsCount: number;
  onNavigateToTestSeries?: () => void;
  onNavigateToSubjects?: () => void;
}

export function DynamicStatsSection({
  totalMcqs,
  totalLaqs,
  totalTestPapers,
  totalSubmissions,
  evaluatedSubmissions,
  activeStudentsCount,
  totalSessionsCount,
  userMcqsAnswered,
  weeklyActivityData,
  subjectsCount,
  chaptersCount,
  doubtsCount,
  onNavigateToTestSeries,
  onNavigateToSubjects
}: DynamicStatsSectionProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'7D' | 'ALL'>('7D');

  // Dynamic calculated percentages and aggregates
  const evaluationRate = totalSubmissions > 0 
    ? Math.round((evaluatedSubmissions / totalSubmissions) * 100) 
    : 100;

  const totalQuestionsBank = totalMcqs + totalLaqs;
  const effectiveActiveStudents = Math.max(activeStudentsCount, totalSessionsCount > 0 ? totalSessionsCount : 1);

  return (
    <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-100 rounded-full text-[11px] font-bold text-blue-700 font-mono">
            <Activity className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
            <span>REAL-TIME PLATFORM METRICS</span>
          </div>
          <p className="text-xs text-slate-500 font-medium font-sans mt-1">
            Live overview of practice banks, mock tests, handwritten evaluation workflow, and student engagement.
          </p>
        </div>

        {/* Action button / Toggle pill */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center text-[11px] font-bold font-mono">
            <button
              onClick={() => setSelectedPeriod('7D')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === '7D' 
                  ? 'bg-white text-blue-600 shadow-xs' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              7-Day Effort
            </button>
            <button
              onClick={() => setSelectedPeriod('ALL')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'ALL' 
                  ? 'bg-white text-blue-600 shadow-xs' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Overall Stats
            </button>
          </div>
        </div>
      </div>

      {/* 4 PRIMARY KEY METRIC BENTO CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* METRIC 1: MOCK TESTS & PRACTICE MCQS */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 hover:border-blue-400 hover:bg-white hover:shadow-md transition-all duration-300 flex flex-col justify-between group bento-hover">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 font-mono">
                Practice MCQs & Quizzes
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-200/60 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Zap className="w-4 h-4" />
              </div>
            </div>

            <div>
              <div className="text-3xl font-black text-slate-850 tracking-tight font-mono flex items-baseline gap-1.5">
                <span>{totalMcqs}</span>
                <span className="text-xs font-semibold text-slate-400 font-sans">Questions</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                Speed MCQ active recall database covering {subjectsCount} core Madhyamik subjects.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-mono font-bold">
            <span className="text-slate-400">Your Solved:</span>
            <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/50">
              {userMcqsAnswered} Answered
            </span>
          </div>
        </div>

        {/* METRIC 2: PRACTICE PAPERS & TEST SERIES */}
        <div 
          onClick={onNavigateToTestSeries}
          className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 hover:border-blue-500 hover:bg-white hover:shadow-md transition-all duration-300 flex flex-col justify-between group cursor-pointer bento-hover"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 font-mono">
                Mock Test Series
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 border border-blue-200/60 flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-4 h-4" />
              </div>
            </div>

            <div>
              <div className="text-3xl font-black text-slate-850 tracking-tight font-mono flex items-baseline gap-1.5">
                <span>{totalTestPapers}</span>
                <span className="text-xs font-semibold text-slate-400 font-sans">Full Papers</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                Handwritten test papers with model answer keys & time bounds.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-mono font-bold">
            <span className="text-slate-400">Submissions:</span>
            <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/50 flex items-center gap-1">
              <span>{totalSubmissions} Uploads</span>
              <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </div>
        </div>

        {/* METRIC 3: ACTIVE STUDENTS & SESSIONS */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 hover:border-emerald-500 hover:bg-white hover:shadow-md transition-all duration-300 flex flex-col justify-between group bento-hover">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 font-mono">
                Active Students
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-200/60 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div>
              <div className="text-3xl font-black text-slate-850 tracking-tight font-mono flex items-baseline gap-1.5">
                <span>{effectiveActiveStudents}</span>
                <span className="text-xs font-semibold text-slate-400 font-sans">Enrolled</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                Madhyamik aspirants actively studying & taking tests across devices.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-mono font-bold">
            <span className="text-slate-400">Status:</span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{activeStudentsCount > 0 ? `${activeStudentsCount} Live Now` : 'Active Prep'}</span>
            </span>
          </div>
        </div>

        {/* METRIC 4: EVALUATED ANSWER SHEETS */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 hover:border-violet-500 hover:bg-white hover:shadow-md transition-all duration-300 flex flex-col justify-between group bento-hover">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 font-mono">
                Evaluated Answer Sheets
              </span>
              <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 border border-violet-200/60 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Award className="w-4 h-4" />
              </div>
            </div>

            <div>
              <div className="text-3xl font-black text-slate-850 tracking-tight font-mono flex items-baseline gap-1.5">
                <span>{evaluatedSubmissions}</span>
                <span className="text-xs font-semibold text-slate-400 font-sans">Reviewed</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                Handwritten answer sheets evaluated with interactive canvas annotations.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-mono font-bold">
            <span className="text-slate-400">Review Rate:</span>
            <span className="text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200/50">
              {evaluationRate}% Evaluated
            </span>
          </div>
        </div>

      </div>

      {/* LOWER DETAILED ANALYTICAL ROW: WEEKLY PRACTICE TREND & CURRICULUM SYLLABUS SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-slate-100 pt-6">
        
        {/* LEFT COLUMN: WEEKLY EFFORT CHART (lg:col-span-8) */}
        <div className="lg:col-span-8 bg-slate-50/50 border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 font-display flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>Student Practice Effort (Last 7 Days)</span>
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Daily active recall questions completed across chapters
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <span>Questions Solved</span>
            </div>
          </div>

          {/* AREA CHART */}
          <div className="h-44 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyActivityData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMcqs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="day" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 10, fill: '#94a3b8' }} 
                  allowDecimals={false} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    borderRadius: '12px', 
                    border: 'none', 
                    color: '#fff', 
                    fontSize: '11px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                  }}
                  itemStyle={{ color: '#60a5fa', fontWeight: 'bold' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '10px', textTransform: 'uppercase' }}
                  formatter={(value: any) => [`${value} MCQs Solved`, 'Activity']}
                />
                <Area 
                  type="monotone" 
                  dataKey="mcqs" 
                  stroke="#2563eb" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#colorMcqs)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RIGHT COLUMN: CURRICULUM SYLLABUS BREAKDOWN (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-slate-50/50 border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 font-display flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Curriculum Scope</span>
            </h3>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              WBBSE Class 10 Syllabus Coverage
            </p>
          </div>

          <div className="space-y-2.5">
            {/* ITEM 1: CORE SUBJECTS */}
            <div 
              onClick={onNavigateToSubjects}
              className="bg-white p-3 rounded-xl border border-slate-200/80 hover:border-blue-500 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition">
                    Class 10 Core Subjects
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {chaptersCount} Total Chapters
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded">
                {subjectsCount}
              </span>
            </div>

            {/* ITEM 2: DESCRIPTIVE LAQ REVISION */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Descriptive Model LAQs
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Pointwise Model Answers
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded">
                {totalLaqs}
              </span>
            </div>

            {/* ITEM 3: DOUBTS RESOLVED */}
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Bookmarked Doubts
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Personalized Revision
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded">
                {doubtsCount}
              </span>
            </div>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 font-mono">
              <span>Total Question Bank:</span>
              <span className="text-blue-600 font-extrabold">{totalQuestionsBank} Items</span>
            </div>
          </div>
        </div>

      </div>

    </section>
  );
}
