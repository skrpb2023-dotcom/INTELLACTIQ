import { useState } from 'react';
import { LAQ, DoubtItem } from '../types';
import { Icon } from './Icons';
import { motion, AnimatePresence } from 'motion/react';

interface LAQEngineProps {
  chapterId: string;
  chapterTitle: string;
  laqs: LAQ[];
  doubts: DoubtItem[];
  onSaveDoubt: (laq: LAQ) => void;
  onRemoveDoubt: (questionId: string) => void;
  onIncrementLaqCount: () => void;
  onBack: () => void;
}

export function LAQEngine({
  chapterId,
  chapterTitle,
  laqs,
  doubts,
  onSaveDoubt,
  onRemoveDoubt,
  onIncrementLaqCount,
  onBack
}: LAQEngineProps) {
  const filteredLaqs = laqs.filter((l) => l.chapterId === chapterId);
  const [expandedLaqId, setExpandedLaqId] = useState<string | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<{ [key: string]: boolean }>({});

  const handleReveal = (laqId: string) => {
    if (!revealedAnswers[laqId]) {
      setRevealedAnswers((prev) => ({ ...prev, [laqId]: true }));
      onIncrementLaqCount(); // increase stats count (once per question per session is fine)
    }
  };

  const handleToggleExpand = (laqId: string) => {
    setExpandedLaqId(expandedLaqId === laqId ? null : laqId);
  };

  if (filteredLaqs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-white rounded-2xl shadow-sm border border-slate-200">
        <div className="p-4 bg-amber-50 rounded-full text-amber-500 mb-4">
          <Icon name="AlertTriangle" size={40} />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2 font-display">No LAQ Questions Found!</h3>
        <p className="text-slate-500 max-w-sm mb-6 text-sm font-medium">
          There are no Long Answer Questions added to this chapter yet. You can add them in the Admin Panel or choose another chapter.
        </p>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition cursor-pointer font-mono tracking-wider"
        >
          <Icon name="ArrowLeft" size={18} />
          RELOAD / CHOOSE CHAPTER
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto animate-fade-in">
      {/* LAQ Top navigation bar */}
      <div className="flex items-center justify-between mb-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <button
          onClick={onBack}
          className="flex items-center gap-2 py-1.5 px-3 hover:bg-slate-200 text-slate-600 rounded-lg transition text-sm cursor-pointer font-mono font-semibold"
        >
          <Icon name="ArrowLeft" size={16} />
          <span>EXIT STUDY MODE</span>
        </button>

        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 font-display">
          Fastrack LAQ Batch (দীর্ঘ উত্তরধর্মী)
        </span>

        <span className="text-sm font-semibold text-slate-650 font-mono">
          {filteredLaqs.length} PAPERS
        </span>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-800 mb-1">{chapterTitle}</h2>
        <p className="text-xs text-slate-500">
          Class 10 Madhyamik suggestion list. Click on a question to view key bullet points and fully expanded answers.
        </p>
      </div>

      {/* LAQ Questions Accordion Accordion */}
      <div className="space-y-4">
        {filteredLaqs.map((laq, idx) => {
          const isExpanded = expandedLaqId === laq.id;
          const isRevealed = revealedAnswers[laq.id] || false;
          const isSavedAsDoubt = doubts.some((d) => d.id === laq.id);

          return (
            <div 
              key={laq.id} 
              className={`bg-white rounded-xl border transition-all duration-300 overflow-hidden ${
                isExpanded 
                  ? 'border-blue-300 shadow-sm' 
                  : 'border-slate-200 hover:border-slate-350 hover:shadow-sm'
              }`}
            >
              {/* Question Bar */}
              <div 
                onClick={() => handleToggleExpand(laq.id)}
                className="p-5 flex items-start gap-4 cursor-pointer select-none justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <span className="mt-1 bg-blue-50 text-blue-700 font-mono text-xs font-bold w-6 h-6 rounded-md flex items-center justify-center shrink-0">
                    Q{idx + 1}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-850 leading-relaxed font-sans">
                    {laq.question}
                  </h3>
                </div>
                
                <div className="flex items-center gap-3 shrink-0 ml-2 mt-1">
                  {isSavedAsDoubt && (
                    <span className="text-rose-500" title="Saved as doubt">
                      <Icon name="Bookmark" className="fill-rose-500" size={16} />
                    </span>
                  )}
                  <div className={`p-1 rounded-lg bg-slate-100 text-slate-400 group-hover:text-slate-600 transition-transform ${
                    isExpanded ? 'rotate-180 text-blue-600 bg-blue-50' : ''
                  }`}>
                    <Icon name="ChevronDown" size={18} />
                  </div>
                </div>
              </div>

              {/* Collapsible Area */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="border-t border-slate-105 bg-slate-50/50"
                  >
                    <div className="p-5 sm:p-6 space-y-6">
                      
                      {/* Interaction Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-slate-205 pb-4">
                        <span className="text-xs font-medium text-slate-400 font-sans">
                          Class 10 Madhyamik standard descriptive question. Try to outline the core headings first.
                        </span>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isSavedAsDoubt) {
                              onRemoveDoubt(laq.id);
                            } else {
                              onSaveDoubt(laq);
                            }
                          }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition font-mono ${
                            isSavedAsDoubt
                              ? 'bg-rose-50 border-rose-200 text-rose-600 font-semibold'
                              : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50'
                          }`}
                        >
                          <Icon name="Bookmark" className={isSavedAsDoubt ? 'fill-rose-500' : ''} size={12} />
                          <span>{isSavedAsDoubt ? 'SAVED TO DOUBTS' : 'BOOKMARK QUESTION'}</span>
                        </button>
                      </div>

                      {/* Not Revealed Yet overlay */}
                      {!isRevealed ? (
                        <div className="py-6 flex flex-col items-center justify-center text-center">
                          <div className="p-3 bg-blue-50 rounded-full text-blue-600 mb-3 animate-pulse">
                            <Icon name="Sparkles" size={24} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-700 mb-1 font-display">Stuck on memory points?</h4>
                          <p className="text-xs text-slate-400 max-w-sm mb-4">
                            Reveal high-yield bullet point concepts and model paragraph answers to memorize easily.
                          </p>
                          <button
                            onClick={() => handleReveal(laq.id)}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer font-mono tracking-wide"
                          >
                            REVEAL KEY POINTS & ANSWER
                          </button>
                        </div>
                      ) : (
                        <motion.div 
                          initial={{ opacity: 0 }} 
                          animate={{ opacity: 1 }}
                          className="space-y-5"
                        >
                          {/* Pointwise memory points */}
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2 flex items-center gap-1.5 font-mono">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              মনে রাখার সুবিধার্থে পয়েন্টসমূহ (Key Memory Points)
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {laq.keyPoints.map((point, pIdx) => (
                                <div key={pIdx} className="bg-emerald-50/40 border border-emerald-100/50 p-3 rounded-xl flex items-start gap-2 text-slate-700">
                                  <Icon name="Check" className="text-emerald-600 shrink-0 mt-0.5" size={14} />
                                  <span className="text-xs sm:text-sm font-medium leading-relaxed">{point}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Full Model Answer */}
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5 font-mono">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                              আদর্শ উত্তরপত্র কাঠামো (Sample Modal Answer)
                            </h4>
                            <div className="bg-white border border-slate-200 p-4 rounded-xl text-slate-705 leading-relaxed text-sm font-sans whitespace-pre-line">
                              {laq.sampleAnswer}
                            </div>
                          </div>
                        </motion.div>
                      )}

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="mt-8 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5 justify-items-center">
        <Icon name="BookOpen" size={14} className="text-blue-500" />
        <span>Try referencing textbook diagrams along with these study points for full credits.</span>
      </div>
    </div>
  );
}
