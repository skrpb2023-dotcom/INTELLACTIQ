import { useState, useEffect, useRef } from 'react';
import { MCQ, DoubtItem } from '../types';
import { Icon } from './Icons';
import { motion } from 'motion/react';
import { playTick, playTimesUpChime, playSuccessJingle, playFailureDrone } from '../utils/audio';

interface QuizEngineProps {
  chapterId: string;
  chapterTitle: string;
  mcqs: MCQ[];
  timerDuration: number;
  isTimerEnabled: boolean;
  doubts: DoubtItem[];
  onSaveDoubt: (mcq: MCQ) => void;
  onRemoveDoubt: (questionId: string) => void;
  onQuizFinish: (scoreResult: { correct: number; total: number }) => void;
  onBack: () => void;
}

export function QuizEngine({
  chapterId,
  chapterTitle,
  mcqs,
  timerDuration,
  isTimerEnabled,
  doubts,
  onSaveDoubt,
  onRemoveDoubt,
  onQuizFinish,
  onBack
}: QuizEngineProps) {
  const filteredQuestions = mcqs.filter((q) => q.chapterId === chapterId);
  
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [score, setScore] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const currentQuestion = filteredQuestions[currentIdx];
  const isLastQuestion = currentIdx === filteredQuestions.length - 1;
  const isQuestionSavedAsDoubt = currentQuestion
    ? doubts.some((d) => d.id === currentQuestion.id)
    : false;

  // Sound/Vibe feedback indicator
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | 'timeout' | null>(null);

  // Restart Timer when question changes
  useEffect(() => {
    if (!currentQuestion) return;
    
    setSelectedOption(null);
    setIsAnswered(false);
    setFeedback(null);
    setTimeLeft(timerDuration);

    if (isTimerEnabled) {
      if (timerRef.current) clearInterval(timerRef.current);
      
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimeout();
            return 0;
          }
          // Highlight tension: play a gentle, high-contrast tick-tock countdown beat
          playTick(prev % 2 === 0);
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIdx, chapterId, timerDuration, isTimerEnabled]);

  const handleTimeout = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsAnswered(true);
    setFeedback('timeout');
    playTimesUpChime();
  };

  const handleOptionClick = (optionIdx: number) => {
    if (isAnswered) return;

    if (timerRef.current) clearInterval(timerRef.current);
    setSelectedOption(optionIdx);
    setIsAnswered(true);

    const isCorrect = optionIdx === currentQuestion.correctAnswerIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
      setFeedback('correct');
      playSuccessJingle();
    } else {
      setFeedback('incorrect');
      playFailureDrone();
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      onQuizFinish({
        correct: score + (feedback === 'correct' ? 1 : 0), // handle boundary count if needed, but score is already updated
        total: filteredQuestions.length
      });
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const toggleDoubt = () => {
    if (!currentQuestion) return;
    if (isQuestionSavedAsDoubt) {
      onRemoveDoubt(currentQuestion.id);
    } else {
      onSaveDoubt(currentQuestion);
    }
  };

  if (filteredQuestions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-white rounded-2xl shadow-sm border border-slate-100">
        <div className="p-4 bg-amber-50 rounded-full text-amber-500 mb-4 animate-bounce">
          <Icon name="AlertTriangle" size={40} />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">No MCQ Questions Found!</h3>
        <p className="text-slate-500 max-w-sm mb-6">
          There are no Multiple Choice Questions added to this chapter yet. You can add them in the Admin Panel or select another chapter.
        </p>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition shadow-md shadow-indigo-100 cursor-pointer"
        >
          <Icon name="ArrowLeft" size={18} />
          Back to Chapter Selection
        </button>
      </div>
    );
  }

  // Determine timer color based on time left
  const timerColor = 
    timeLeft > (timerDuration * 0.6) 
      ? 'border-emerald-500 text-emerald-600 bg-emerald-50' 
      : timeLeft > (timerDuration * 0.3) 
        ? 'border-amber-500 text-amber-600 bg-amber-50' 
        : 'border-rose-500 text-rose-600 bg-rose-50 animate-pulse';

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Quiz Top bar */}
      <div className="flex items-center justify-between mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <button
          onClick={onBack}
          className="flex items-center gap-2 py-1.5 px-3 hover:bg-slate-200 text-slate-600 rounded-lg transition text-sm cursor-pointer font-mono"
        >
          <Icon name="ArrowLeft" size={16} />
          <span>EXIT QUIZ</span>
        </button>

        <span className="text-xs font-bold uppercase tracking-widest text-slate-400 font-display">
          Fastrack Quiz Batch
        </span>

        <span className="text-sm font-semibold text-slate-700 font-mono">
          Q. {currentIdx + 1}/{filteredQuestions.length}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-200 rounded-full mb-6 overflow-hidden">
        <div 
          className="h-full bg-blue-600 transition-all duration-300" 
          style={{ width: `${((currentIdx + 1) / filteredQuestions.length) * 100}%` }}
        />
      </div>

      {/* Main Study Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 mb-6">
        
        {/* Header: Timer and Doubt button */}
        <div className="flex items-center justify-between mb-6">
          {/* Timer Display */}
          {isTimerEnabled ? (
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold transition-all ${timerColor}`}>
              <Icon name="Clock" size={17} />
              <span>{timeLeft}s</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-400 bg-slate-50 font-mono text-xs">
              <Icon name="Clock" size={15} />
              <span>TIMER OFF</span>
            </div>
          )}

          {/* Save to doubted button */}
          <button
            onClick={toggleDoubt}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg border transition font-bold text-xs cursor-pointer font-mono ${
              isQuestionSavedAsDoubt
                ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-sm shadow-rose-100/30'
                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Icon 
              name="Bookmark" 
              size={13} 
              className={isQuestionSavedAsDoubt ? 'fill-rose-500' : ''} 
            />
            <span>{isQuestionSavedAsDoubt ? 'SAVED TO DOUBTS' : 'SAVE TO MY DOUBTS'}</span>
          </button>
        </div>

        {/* Question body (In Bengali) */}
        <div className="mb-8">
          <span className="inline-block px-2.5 py-0.5 text-[10px] font-bold uppercase bg-blue-50 text-blue-600 rounded font-mono">
            Bengali Question
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 leading-relaxed font-sans">
            {currentQuestion.question}
          </h2>
        </div>

        {/* Options Selection (Bengali) */}
        <div className="space-y-3 mb-6">
          {currentQuestion.options.map((option, idx) => {
            let optionStyles = 'border-slate-200 hover:border-blue-450 hover:bg-slate-50/55 text-slate-700';

            if (isAnswered) {
              if (idx === currentQuestion.correctAnswerIndex) {
                // Correct Answer always gets highlighted Green
                optionStyles = 'border-emerald-500 bg-emerald-50/80 text-emerald-800 font-medium shadow-sm shadow-emerald-100';
              } else if (selectedOption === idx) {
                // If this is the wrong option clicked
                optionStyles = 'border-rose-400 bg-rose-50/80 text-rose-800';
              } else {
                // Dim down other options
                optionStyles = 'border-slate-100 bg-slate-50/40 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                disabled={isAnswered}
                onClick={() => handleOptionClick(idx)}
                className={`w-full text-left p-4 rounded-xl border flex items-center justify-between group transition cursor-pointer ${optionStyles}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs font-mono border ${
                    isAnswered && idx === currentQuestion.correctAnswerIndex
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : isAnswered && selectedOption === idx
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 border-slate-200 text-slate-500 group-hover:bg-slate-200'
                  }`}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-base sm:text-lg font-medium leading-normal">{option}</span>
                </div>

                {isAnswered && idx === currentQuestion.correctAnswerIndex && (
                  <Icon name="CheckCircle2" className="text-emerald-500 shrink-0" size={20} />
                )}
                {isAnswered && selectedOption === idx && idx !== currentQuestion.correctAnswerIndex && (
                  <Icon name="XCircle" className="text-rose-500 shrink-0" size={20} />
                )}
              </button>
            );
          })}
        </div>

        {/* Correct/Incorrect Notification Bar */}
        {isAnswered && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl mb-6 border ${
              feedback === 'correct' 
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                : feedback === 'timeout'
                  ? 'bg-amber-50 border-amber-100 text-amber-800'
                  : 'bg-rose-50 border-rose-100 text-rose-800'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Icon 
                name={feedback === 'correct' ? 'CheckCircle2' : feedback === 'timeout' ? 'Clock' : 'XCircle'} 
                className="mt-0.5" 
                size={20} 
              />
              <div>
                <p className="font-bold text-sm">
                  {feedback === 'correct' 
                    ? 'Excellent! Correct Answer.' 
                    : feedback === 'timeout' 
                      ? 'Out of Time!' 
                      : 'Incorrect Answer.'}
                </p>
                {currentQuestion.explanation && (
                  <p className="text-sm mt-1 opacity-90 leading-relaxed font-sans font-medium">
                    {currentQuestion.explanation}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Next Question navigation button */}
        {isAnswered && (
          <button
            onClick={handleNext}
            className="w-full py-4 px-6 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 group shadow-lg shadow-slate-100/20 cursor-pointer font-mono tracking-widest uppercase text-xs"
          >
            <span>{isLastQuestion ? 'View Quiz Results' : 'Next Question'}</span>
            <Icon 
              name={isLastQuestion ? 'Award' : 'ChevronRight'} 
              className="group-hover:translate-x-1 transition-transform" 
              size={18} 
            />
          </button>
        )}
      </div>

      {/* Secondary Information Tip */}
      <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5 font-sans justify-items-center">
        <Icon name="Lightbulb" size={14} className="text-blue-500" />
        <span>Stuck on this concept? Bookmark it to solve later on your "My Doubts" page.</span>
      </div>
    </div>
  );
}
