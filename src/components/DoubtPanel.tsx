import { useState } from 'react';
import { DoubtItem, Subject } from '../types';
import { Icon } from './Icons';
import { motion, AnimatePresence } from 'motion/react';

interface DoubtPanelProps {
  doubts: DoubtItem[];
  subjects: Subject[];
  onRemoveDoubt: (id: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
}

export function DoubtPanel({ doubts, subjects, onRemoveDoubt, onUpdateNotes }: DoubtPanelProps) {
  const [filterType, setFilterType] = useState<'ALL' | 'MCQ' | 'LAQ'>('ALL');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesData, setNotesData] = useState<{ [key: string]: string }>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getSubjectName = (subId: string) => {
    const s = subjects.find((sub) => sub.id === subId);
    return s ? s.name : 'General Category';
  };

  const handleStartEditingNotes = (item: DoubtItem) => {
    setEditingNotesId(item.id);
    setNotesData((prev) => ({
      ...prev,
      [item.id]: item.notes || ''
    }));
  };

  const handleSaveNotes = (id: string) => {
    onUpdateNotes(id, notesData[id] || '');
    setEditingNotesId(null);
  };

  const handleNotesChange = (id: string, text: string) => {
    setNotesData((prev) => ({
      ...prev,
      [id]: text
    }));
  };

  // Filter logic
  const filteredDoubts = doubts.filter((item) => {
    const passType = filterType === 'ALL' || item.type === filterType;
    const passSubject = filterSubject === 'ALL' || item.subjectId === filterSubject;
    return passType && passSubject;
  });

  return (
    <div className="w-full max-w-4xl mx-auto animate-fade-in">
      {/* Head section */}
      <div className="bg-white rounded-2xl p-6 mb-6 border border-slate-205 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-rose-50 rounded-xl text-rose-500 shrink-0 border border-rose-100">
            <Icon name="Bookmark" className="fill-rose-500" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-800 mb-1">My Doubts Study Desk</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-sans font-medium">
              These are questions you flagged during quizzes and study blocks. Write custom study notes, test yourself, and delete items from here once you are confident.
            </p>
          </div>
        </div>
      </div>

      {/* Filters Hub bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Type Filters */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-2 font-mono">Type:</span>
          {(['ALL', 'MCQ', 'LAQ'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition font-mono tracking-wider ${
                filterType === t
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              {t === 'ALL' ? 'SHOW ALL' : t === 'MCQ' ? 'MCQ QUIZZES' : 'LAQ LONG PAPERS'}
            </button>
          ))}
        </div>

        {/* Subject dropdown */}
        <div className="flex items-center gap-2 self-start md:self-auto w-full md:w-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 shrink-0 font-mono">Subject:</span>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="w-full md:w-48 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-650 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty doubts block */}
      {filteredDoubts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="p-4 bg-slate-50 rounded-full text-slate-300 w-16 h-16 flex items-center justify-center mx-auto mb-4 border border-slate-100">
            <Icon name="Bookmark" size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-1">Your doubt deck is empty!</h3>
          <p className="text-slate-400 text-sm max-w-sm mx-auto">
            Try going into a Speed Quiz or Study block and click "Save to My Doubts" on challenging questions.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDoubts.map((item) => {
            const isExpanded = expandedId === item.id;
            const isEditingNotes = editingNotesId === item.id;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-xl border transition-all ${
                  isExpanded ? 'border-blue-300 shadow-sm' : 'border-slate-200 hover:border-slate-350'
                }`}
              >
                {/* Header line click triggers expands */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="p-5 flex items-start justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded uppercase tracking-wider font-mono border ${
                        item.type === 'MCQ'
                          ? 'bg-amber-50 text-amber-800 border-amber-100'
                          : 'bg-blue-50 text-blue-800 border-blue-100'
                      }`}>
                        {item.type}
                      </span>
                      <span className="text-slate-400 text-xs">•</span>
                      <span className="text-slate-500 text-xs font-semibold">
                        {getSubjectName(item.subjectId)}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed font-sans">
                      {item.question}
                    </h3>

                    {/* Quick status displays summary notes if they exist */}
                    {item.notes && !isExpanded && (
                      <div className="flex items-center gap-1.5 text-xs text-rose-500 bg-rose-50/50 border border-rose-105/50 px-2.5 py-1 rounded-md max-w-fit font-sans font-semibold">
                        <Icon name="Save" size={11} />
                        <span className="truncate max-w-xs font-medium">Notes: {item.notes}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 mt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDoubt(item.id);
                      }}
                      className="p-1.5 text-slate-300 hover:text-rose-505 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Doubt"
                    >
                      <Icon name="Trash2" size={16} />
                    </button>
                    
                    <div className={`p-1 rounded-lg bg-slate-50 text-slate-400 ${
                      isExpanded ? 'rotate-180 text-blue-600 bg-blue-50' : ''
                    }`}>
                      <Icon name="ChevronDown" size={16} />
                    </div>
                  </div>
                </div>

                {/* Body details */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-slate-50 bg-slate-50/40 p-5 sm:p-6"
                    >
                      <div className="space-y-5">
                                               {/* Answers block custom by type (MCQ options vs LAQ keys) */}
                        {item.type === 'MCQ' && item.options && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">Answer Key:</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {item.options.map((opt, idx) => {
                                const isCorrect = idx === item.correctAnswerIndex;
                                return (
                                  <div
                                    key={idx}
                                    className={`p-3 rounded-lg border text-xs flex items-center justify-between font-medium ${
                                      isCorrect
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        : 'bg-white border-slate-200 text-slate-400'
                                    }`}
                                  >
                                    <span>{String.fromCharCode(65 + idx)}) {opt}</span>
                                    {isCorrect && <Icon name="CheckCircle2" className="text-emerald-600" size={16} />}
                                  </div>
                                );
                              })}
                            </div>
                            {item.sampleAnswer && (
                              <div className="mt-2 bg-emerald-50/45 p-3 rounded-lg border border-emerald-100 text-xs text-emerald-850">
                                <strong>Explanation:</strong> {item.sampleAnswer}
                              </div>
                            )}
                          </div>
                        )}

                        {item.type === 'LAQ' && (
                          <div className="space-y-4">
                            {item.keyPoints && (
                              <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450 mb-2 font-mono">Key Memory Points:</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {item.keyPoints.map((pt, ptIdx) => (
                                    <div key={ptIdx} className="bg-white border border-slate-200 p-2.5 rounded-lg text-xs font-semibold text-slate-650 flex items-start gap-1.5 font-sans">
                                      <Icon name="Check" size={12} className="text-blue-500 shrink-0 mt-0.5" />
                                      <span>{pt}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {item.sampleAnswer && (
                              <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450 mb-1.5 font-mono">Sample Answer Model:</h4>
                                <div className="bg-white p-3.5 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed font-sans whitespace-pre-line">
                                  {item.sampleAnswer}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* STUDY NOTES WRITING SECTION */}
                        <div className="border-t border-slate-200 pt-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                              <Icon name="Save" size={14} className="text-rose-500" />
                              My Revision study notes
                            </h4>
                            
                            {!isEditingNotes && (
                              <button
                                onClick={() => handleStartEditingNotes(item)}
                                className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline cursor-pointer"
                              >
                                {item.notes ? 'Edit Notes' : '+ Add Study Note'}
                              </button>
                            )}
                          </div>

                          {isEditingNotes ? (
                            <div className="space-y-2">
                              <textarea
                                value={notesData[item.id] || ''}
                                onChange={(e) => handleNotesChange(item.id, e.target.value)}
                                placeholder="Type helpful exam tips here (e.g. 'Must draw beautiful block diagram for this question! Marks guaranteed.')"
                                className="w-full p-3 text-sm border border-rose-200 focus:outline-none focus:ring-1 focus:ring-rose-400 bg-white rounded-xl placeholder-slate-350 shadow-inner"
                                rows={3}
                              />
                              <div className="flex items-center gap-2 justify-end">
                                <button
                                  onClick={() => setEditingNotesId(null)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleSaveNotes(item.id)}
                                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shadow-sm"
                                >
                                  Save Study Notes
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-rose-50/50 border border-dashed border-rose-200/60 p-3 rounded-xl">
                              {item.notes ? (
                                <p className="text-xs sm:text-sm text-slate-650 font-sans italic leading-relaxed whitespace-pre-line">
                                  "{item.notes}"
                                </p>
                              ) : (
                                <p className="text-xs text-slate-400 font-sans">
                                  No revision notes written yet. Jot down keys, reference years, or warnings here.
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
