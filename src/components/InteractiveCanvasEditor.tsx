import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  Check, 
  X, 
  PenTool, 
  RotateCcw, 
  Trash2, 
  Sparkles, 
  Save, 
  Type, 
  Highlighter, 
  Send, 
  Plus, 
  Minus,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Award,
  BookOpen,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCw,
  Eye,
  FileText,
  Upload,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { StudentTestSubmission, TestSeriesPaper, QuestionBreakdownItem } from '../types';
import { compressDataUrl } from '../utils/imageCompressor';

// Setup pdfjs worker
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
}

interface InteractiveCanvasEditorProps {
  submission: StudentTestSubmission;
  testPaper?: TestSeriesPaper;
  onSave: (updatedData: Partial<StudentTestSubmission>) => Promise<void>;
  onClose: () => void;
}

type ToolMode = 'pen' | 'highlighter' | 'eraser' | 'stamp_tick' | 'stamp_cross' | 'stamp_plus1' | 'stamp_plus5' | 'text';

export const InteractiveCanvasEditor: React.FC<InteractiveCanvasEditorProps> = ({
  submission,
  testPaper,
  onSave,
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Active File URL (use evaluated if available, else raw upload)
  const [activeUrl, setActiveUrl] = useState<string>(
    submission.evaluatedAnswerSheetUrl || submission.answerSheetUrl || ''
  );

  // File Type detection
  const isImageDataUrl = activeUrl.startsWith('data:image/');
  const isPdfDataUrl = activeUrl.startsWith('data:application/pdf');

  const isPdfFile = !isImageDataUrl && (
    isPdfDataUrl ||
    (activeUrl.startsWith('data:') 
      ? false 
      : (submission.answerSheetFileType === 'pdf' || activeUrl.toLowerCase().split('?')[0].endsWith('.pdf'))
    )
  );

  // PDF Document state
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfNumPages, setPdfNumPages] = useState<number>(0);
  const [pdfCurrentPage, setPdfCurrentPage] = useState<number>(1);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Viewing & Zoom controls
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<ToolMode>('pen');
  const [color, setColor] = useState('#dc2626'); // Red for marking
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [canvasHistory, setCanvasHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageLoadError, setImageLoadError] = useState<string | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);

  // Evaluation Form state
  const [scoreObtained, setScoreObtained] = useState<number>(submission.scoreObtained ?? 0);
  const [totalMarks, setTotalMarks] = useState<number>(submission.totalMarks || testPaper?.totalMarks || 50);
  const [correctCount, setCorrectCount] = useState<number>(submission.correctCount ?? 0);
  const [incorrectCount, setIncorrectCount] = useState<number>(submission.incorrectCount ?? 0);
  const [adminFeedback, setAdminFeedback] = useState<string>(submission.adminFeedback || '');
  const [questionBreakdown, setQuestionBreakdown] = useState<QuestionBreakdownItem[]>(
    submission.questionBreakdown || [
      { questionNum: 'Q1', marksObtained: 0, maxMarks: 5, comments: '' }
    ]
  );
  
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [evaluationMode, setEvaluationMode] = useState<'custom' | 'ai'>('custom');
  const [textInput, setTextInput] = useState('');
  const [textPos, setTextPos] = useState<{ x: number; y: number } | null>(null);

  // LOAD PDF DOCUMENT IF PDF FILE
  useEffect(() => {
    if (!isPdfFile || !activeUrl) return;

    let isMounted = true;
    setPdfLoading(true);
    setPdfError(null);

    const loadPdf = async () => {
      try {
        let pdf: pdfjsLib.PDFDocumentProxy;

        if (activeUrl.startsWith('data:')) {
          const base64Data = activeUrl.split(',')[1] || activeUrl;
          const binaryStr = window.atob(base64Data);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        } else {
          try {
            const res = await fetch(activeUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const arrayBuffer = await res.arrayBuffer();
            pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
          } catch {
            pdf = await pdfjsLib.getDocument({ url: activeUrl, withCredentials: false }).promise;
          }
        }

        if (isMounted) {
          setPdfDoc(pdf);
          setPdfNumPages(pdf.numPages);
          setPdfCurrentPage(1);
          setPdfLoading(false);
          setImageLoaded(true);
        }
      } catch (err: any) {
        console.error('InteractiveCanvasEditor PDF parse error:', err);
        if (isMounted) {
          setPdfError('Could not render PDF directly. You can open or download the file directly, or upload an image version.');
          setPdfLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      isMounted = false;
    };
  }, [activeUrl, isPdfFile]);

  // LOAD IMAGE IF IMAGE FILE
  useEffect(() => {
    if (isPdfFile || !activeUrl) {
      if (!activeUrl) setImageLoadError('No answer sheet file provided by student.');
      return;
    }

    setImageLoadError(null);
    setImageLoaded(false);

    const img = new Image();
    if (!activeUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      setImgElement(img);
      setImageLoaded(true);
    };

    img.onerror = () => {
      console.warn('Anonymous CORS load failed, retrying without crossOrigin...');
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        setImgElement(fallbackImg);
        setImageLoaded(true);
      };
      fallbackImg.onerror = () => {
        setImageLoadError('Failed to load answer sheet image. The URL may be expired or inaccessible.');
      };
      fallbackImg.src = activeUrl;
    };

    img.src = activeUrl;
  }, [activeUrl, isPdfFile]);

  // REDRAW CANVAS WHEN PDF / IMAGE / ZOOM / ROTATION / PAGE CHANGES
  const redrawCanvas = useCallback(async () => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseContainerWidth = Math.min(containerRef.current.clientWidth - 32, 900);

    if (isPdfFile && pdfDoc) {
      try {
        const page = await pdfDoc.getPage(pdfCurrentPage);
        const baseViewport = page.getViewport({ scale: 1.0 });
        const fitScale = (baseContainerWidth / baseViewport.width) * zoomLevel;
        const viewport = page.getViewport({ scale: fitScale, rotation });

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport }).promise;

        try {
          const initialData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          setCanvasHistory([initialData]);
          setHistoryIndex(0);
        } catch {
          // ignore
        }
      } catch (err) {
        console.error('Error rendering PDF page on canvas:', err);
      }
    } else if (!isPdfFile && imgElement && imageLoaded) {
      const scale = (baseContainerWidth / imgElement.width) * zoomLevel;

      canvas.width = imgElement.width * scale;
      canvas.height = imgElement.height * scale;

      ctx.save();
      if (rotation !== 0) {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);
      }

      ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      try {
        const initialData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setCanvasHistory([initialData]);
        setHistoryIndex(0);
      } catch {
        // ignore
      }
    }
  }, [isPdfFile, pdfDoc, pdfCurrentPage, imgElement, imageLoaded, zoomLevel, rotation]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  // Canvas history & undo
  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const newImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const newHistory = canvasHistory.slice(0, historyIndex + 1);
      newHistory.push(newImageData);
      setCanvasHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    } catch {
      // Ignore if canvas is tainted
    }
  };

  const handleUndo = () => {
    if (historyIndex <= 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prevIndex = historyIndex - 1;
    ctx.putImageData(canvasHistory[prevIndex], 0, 0);
    setHistoryIndex(prevIndex);
  };

  // Coordinates helper
  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getCanvasPos(e);

    if (tool === 'stamp_tick' || tool === 'stamp_cross' || tool === 'stamp_plus1' || tool === 'stamp_plus5') {
      drawStamp(pos.x, pos.y, tool);
      saveToHistory();
      return;
    }

    if (tool === 'text') {
      setTextPos(pos);
      return;
    }

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);

    ctx.strokeStyle = tool === 'highlighter' ? 'rgba(250, 204, 21, 0.45)' : tool === 'eraser' ? '#ffffff' : color;
    ctx.lineWidth = (tool === 'highlighter' ? strokeWidth * 4 : tool === 'eraser' ? strokeWidth * 6 : strokeWidth) * zoomLevel;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getCanvasPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveToHistory();
  };

  const drawStamp = (x: number, y: number, stampType: ToolMode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    const scaleFactor = Math.max(0.8, zoomLevel);

    if (stampType === 'stamp_tick') {
      ctx.strokeStyle = '#16a34a'; // Green tick
      ctx.lineWidth = 4 * scaleFactor;
      ctx.beginPath();
      ctx.arc(x, y, 18 * scaleFactor, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 9 * scaleFactor, y);
      ctx.lineTo(x - 2 * scaleFactor, y + 7 * scaleFactor);
      ctx.lineTo(x + 9 * scaleFactor, y - 7 * scaleFactor);
      ctx.stroke();
    } else if (stampType === 'stamp_cross') {
      ctx.strokeStyle = '#dc2626'; // Red cross
      ctx.lineWidth = 4 * scaleFactor;
      ctx.beginPath();
      ctx.arc(x, y, 18 * scaleFactor, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 8 * scaleFactor, y - 8 * scaleFactor);
      ctx.lineTo(x + 8 * scaleFactor, y + 8 * scaleFactor);
      ctx.moveTo(x + 8 * scaleFactor, y - 8 * scaleFactor);
      ctx.lineTo(x - 8 * scaleFactor, y + 8 * scaleFactor);
      ctx.stroke();
    } else if (stampType === 'stamp_plus1') {
      ctx.fillStyle = '#dc2626';
      ctx.font = `bold ${20 * scaleFactor}px sans-serif`;
      ctx.fillText('+1', x - 12 * scaleFactor, y + 7 * scaleFactor);
    } else if (stampType === 'stamp_plus5') {
      ctx.fillStyle = '#16a34a';
      ctx.font = `bold ${22 * scaleFactor}px sans-serif`;
      ctx.fillText('+5', x - 14 * scaleFactor, y + 7 * scaleFactor);
    }
    ctx.restore();
  };

  const applyTextToCanvas = () => {
    if (!textPos || !textInput.trim() || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.max(14, strokeWidth * 4 + 12)}px sans-serif`;
    ctx.fillText(textInput, textPos.x, textPos.y);
    ctx.restore();

    setTextInput('');
    setTextPos(null);
    saveToHistory();
  };

  // Run Gemini AI Automated Evaluation
  const handleRunAiEvaluation = async () => {
    setIsAiLoading(true);
    setAiError(null);
    setAiSuccessMessage(null);

    try {
      const response = await fetch('/api/evaluate-answer-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answerSheetBase64: activeUrl,
          mimeType: isPdfFile ? 'application/pdf' : 'image/png',
          solutionPaperBase64: testPaper?.solutionPaperUrl,
          solutionPaperMimeType: testPaper?.solutionPaperFileType === 'pdf' ? 'application/pdf' : 'image/png',
          solutionText: testPaper?.solutionText,
          testName: submission.testName,
          maxMarks: totalMarks,
          studentName: submission.studentName
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to complete AI evaluation');
      }

      const aiResult = await response.json();
      setScoreObtained(aiResult.scoreObtained ?? 0);
      setTotalMarks(aiResult.totalMarks || totalMarks);
      setCorrectCount(aiResult.correctCount ?? 0);
      setIncorrectCount(aiResult.incorrectCount ?? 0);
      setAdminFeedback(aiResult.adminFeedback || '');
      if (Array.isArray(aiResult.questionBreakdown)) {
        setQuestionBreakdown(aiResult.questionBreakdown);
      }

      setAiSuccessMessage(`✨ Gemini AI evaluation completed! Score: ${aiResult.scoreObtained}/${aiResult.totalMarks}. Review feedback below.`);
    } catch (err: any) {
      console.error('AI Evaluation error:', err);
      setAiError(err.message || 'Error occurred during AI check.');
    } finally {
      setIsAiLoading(false);
    }
  };

  // Save and optional publish
  const handleSaveEvaluation = async (publish: boolean) => {
    setIsSaving(true);
    try {
      let evaluatedUrl = activeUrl;
      if (canvasRef.current) {
        try {
          const rawJpeg = canvasRef.current.toDataURL('image/jpeg', 0.85);
          evaluatedUrl = await compressDataUrl(rawJpeg, 1400, 0.8);
        } catch (e) {
          console.warn('Could not compress canvas export:', e);
        }
      }

      const updatedPayload: Partial<StudentTestSubmission> = {
        answerSheetUrl: activeUrl,
        evaluatedAnswerSheetUrl: evaluatedUrl,
        scoreObtained,
        totalMarks,
        correctCount,
        incorrectCount,
        adminFeedback,
        questionBreakdown,
        status: publish ? 'checked' : 'evaluating',
        isResultPublished: publish,
        evaluatedAt: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
        evaluatedBy: evaluationMode === 'ai' ? 'gemini_ai' : 'manual'
      };

      await onSave(updatedPayload);
      onClose();
    } catch (err) {
      console.error('Error saving evaluation:', err);
      alert('Failed to save evaluation. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Re-attach or upload student file fallback
  const handleManualFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawUrl = event.target?.result as string;
      setActiveUrl(rawUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleOpenNewTab = () => {
    window.open(activeUrl, '_blank');
  };

  // Question breakdown table handlers
  const addBreakdownRow = () => {
    const nextNum = `Q${questionBreakdown.length + 1}`;
    setQuestionBreakdown([...questionBreakdown, { questionNum: nextNum, marksObtained: 0, maxMarks: 5, comments: '' }]);
  };

  const removeBreakdownRow = (index: number) => {
    setQuestionBreakdown(questionBreakdown.filter((_, i) => i !== index));
  };

  const updateBreakdownRow = (index: number, key: keyof QuestionBreakdownItem, val: any) => {
    const updated = [...questionBreakdown];
    updated[index] = { ...updated[index], [key]: val };
    setQuestionBreakdown(updated);

    if (key === 'marksObtained') {
      const sum = updated.reduce((acc, curr) => acc + (Number(curr.marksObtained) || 0), 0);
      setScoreObtained(sum);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto font-sans">
      <div className={`bg-white rounded-3xl shadow-2xl border border-slate-200 w-full flex flex-col overflow-hidden transition-all duration-300 ${
        isFullscreen ? 'max-w-full h-full rounded-none' : 'max-w-7xl max-h-[94vh]'
      }`}>
        
        {/* MODAL HEADER WITH EVALUATION MODES */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 font-display">
                <span>Evaluating Answer Sheet:</span>
                <span className="text-rose-400 font-mono underline">{submission.studentName}</span>
              </h2>
              <p className="text-xs text-slate-400 font-sans">
                {submission.testName} • Submitted on {submission.submittedAt}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode 1: Custom Check */}
            <button
              onClick={() => setEvaluationMode('custom')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                evaluationMode === 'custom'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <PenTool className="w-4 h-4" />
              <span>a) Custom Check (Manual)</span>
            </button>

            {/* Mode 2: Check with Gemini AI */}
            <button
              onClick={() => {
                setEvaluationMode('ai');
                handleRunAiEvaluation();
              }}
              disabled={isAiLoading || !activeUrl}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                evaluationMode === 'ai'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md ring-2 ring-purple-400/50'
                  : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50 hover:bg-indigo-900'
              }`}
            >
              <Sparkles className={`w-4 h-4 text-purple-300 ${isAiLoading ? 'animate-spin' : ''}`} />
              <span>{isAiLoading ? 'Evaluating with Gemini AI...' : 'b) Check with Gemini AI'}</span>
            </button>

            {/* Toggle Fullscreen */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Close Modal */}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MAIN BODY SPLIT VIEW */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          
          {/* LEFT COLUMN: HIGH RESOLUTION PREVIEW WINDOW & DRAWING CANVAS (lg:col-span-7) */}
          <div className="lg:col-span-7 bg-slate-950 p-4 flex flex-col items-center justify-between overflow-y-auto relative min-h-[500px]">
            
            {/* Multi-Page Selector Bar (for Multi-File/Multi-Image Submissions) */}
            {submission.answerSheetPages && submission.answerSheetPages.length > 1 && (
              <div className="w-full mb-2 p-2 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
                <span className="text-[11px] font-bold text-rose-400 flex items-center gap-1.5 shrink-0 pl-1">
                  <FileText className="w-3.5 h-3.5" />
                  Submission Pages ({submission.answerSheetPages.length} Pages):
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveUrl(submission.answerSheetUrl)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition shrink-0 ${
                      activeUrl === submission.answerSheetUrl
                        ? 'bg-rose-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Combined / All Pages
                  </button>
                  {submission.answerSheetPages.map((pageUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveUrl(pageUrl)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition shrink-0 ${
                        activeUrl === pageUrl
                          ? 'bg-rose-600 text-white font-bold shadow'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Page {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* TOOLBAR CONTROLS */}
            <div className="w-full mb-3 p-2.5 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 shadow-lg sticky top-0 z-20 backdrop-blur-md">
              
              {/* Drawing Tools */}
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  onClick={() => setTool('pen')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                    tool === 'pen' ? 'bg-rose-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title="Red Marking Pen"
                >
                  <PenTool className="w-4 h-4" />
                  <span className="hidden sm:inline">Pen</span>
                </button>

                <button
                  onClick={() => setTool('highlighter')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                    tool === 'highlighter' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title="Highlighter"
                >
                  <Highlighter className="w-4 h-4" />
                  <span className="hidden sm:inline">Highlight</span>
                </button>

                <button
                  onClick={() => setTool('stamp_tick')}
                  className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                    tool === 'stamp_tick' ? 'bg-emerald-600 text-white shadow' : 'text-emerald-400 hover:bg-slate-800'
                  }`}
                  title="Stamp Correct Tick (✔)"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>✔</span>
                </button>

                <button
                  onClick={() => setTool('stamp_cross')}
                  className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                    tool === 'stamp_cross' ? 'bg-rose-600 text-white shadow' : 'text-rose-400 hover:bg-slate-800'
                  }`}
                  title="Stamp Incorrect Cross (✘)"
                >
                  <XCircle className="w-4 h-4" />
                  <span>✘</span>
                </button>

                <button
                  onClick={() => setTool('stamp_plus1')}
                  className={`px-2 py-1 rounded-xl text-xs font-bold transition ${
                    tool === 'stamp_plus1' ? 'bg-rose-600 text-white shadow' : 'text-rose-300 hover:bg-slate-800 border border-slate-700'
                  }`}
                >
                  +1
                </button>

                <button
                  onClick={() => setTool('stamp_plus5')}
                  className={`px-2 py-1 rounded-xl text-xs font-bold transition ${
                    tool === 'stamp_plus5' ? 'bg-emerald-600 text-white shadow' : 'text-emerald-300 hover:bg-slate-800 border border-slate-700'
                  }`}
                >
                  +5
                </button>

                <button
                  onClick={() => setTool('text')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                    tool === 'text' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title="Add Text Comment on Paper"
                >
                  <Type className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setTool('eraser')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                    tool === 'eraser' ? 'bg-slate-700 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title="Eraser"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* ZOOM, ROTATE, PAGE NAV & VIEW CONTROLS */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* PDF Page Navigation */}
                {isPdfFile && pdfNumPages > 1 && (
                  <div className="flex items-center bg-slate-800 rounded-xl px-2.5 py-1 text-slate-300 font-mono text-xs gap-1">
                    <button
                      onClick={() => setPdfCurrentPage(p => Math.max(1, p - 1))}
                      disabled={pdfCurrentPage <= 1}
                      className="p-1 hover:text-white disabled:opacity-30"
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-bold min-w-[50px] text-center">
                      Page {pdfCurrentPage}/{pdfNumPages}
                    </span>
                    <button
                      onClick={() => setPdfCurrentPage(p => Math.min(pdfNumPages, p + 1))}
                      disabled={pdfCurrentPage >= pdfNumPages}
                      className="p-1 hover:text-white disabled:opacity-30"
                      title="Next Page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Zoom */}
                <div className="flex items-center bg-slate-800 rounded-xl p-1 text-slate-300 font-mono text-xs">
                  <button
                    onClick={() => setZoomLevel(prev => Math.max(0.5, prev - 0.25))}
                    className="p-1 hover:text-white rounded hover:bg-slate-700"
                    title="Zoom Out (-)"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-bold min-w-[45px] text-center">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel(prev => Math.min(3.0, prev + 0.25))}
                    className="p-1 hover:text-white rounded hover:bg-slate-700"
                    title="Zoom In (+)"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setZoomLevel(1.0)}
                    className="px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white"
                    title="Reset Zoom 100%"
                  >
                    100%
                  </button>
                </div>

                <button
                  onClick={() => setRotation(prev => (prev + 90) % 360)}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition"
                  title="Rotate 90°"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                <button
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition disabled:opacity-30"
                  title="Undo last mark"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                {activeUrl && (
                  <button
                    onClick={handleOpenNewTab}
                    className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition flex items-center gap-1 text-xs"
                    title="Open Document in New Tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}
              </div>

            </div>

            {/* PREVIEW CANVAS CONTAINER */}
            <div 
              ref={containerRef} 
              className="relative w-full flex-1 flex justify-center items-center shadow-2xl rounded-2xl overflow-auto border border-slate-800 bg-slate-900/90 p-2 max-h-[70vh]"
            >
              
              {/* IF ERROR STATE */}
              {(imageLoadError || pdfError) && (
                <div className="py-16 px-6 text-center text-slate-300 max-w-md space-y-4 bg-slate-900 rounded-2xl border border-slate-800">
                  <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white font-display">Document Load Notice</h3>
                    <p className="text-xs text-slate-400">{imageLoadError || pdfError}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <p className="text-[11px] text-slate-400">Re-attach or upload student file to continue evaluation:</p>
                    <div className="flex items-center justify-center gap-2">
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow">
                        <Upload className="w-4 h-4" />
                        <span>Upload File</span>
                        <input 
                          type="file" 
                          accept="image/*,application/pdf" 
                          onChange={handleManualFileUpload} 
                          className="hidden" 
                        />
                      </label>
                      <button
                        onClick={handleOpenNewTab}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open Window</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* LOADING STATE */}
              {(pdfLoading || (!isPdfFile && !imageLoaded && !imageLoadError && activeUrl)) && (
                <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
                  <Loader2 className="w-10 h-10 text-rose-500 animate-spin" />
                  <p className="text-xs font-mono font-semibold text-slate-300">
                    {pdfLoading ? 'Parsing & Rendering PDF Answer Sheet...' : 'Loading High-Res Student Answer Sheet...'}
                  </p>
                </div>
              )}

              {/* CANVAS RENDERER FOR BOTH PDF AND IMAGE */}
              <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className={`max-w-full cursor-crosshair touch-none transition-transform duration-200 shadow-2xl rounded-xl border border-slate-800 bg-white ${
                  !imageLoaded && !pdfDoc ? 'hidden' : 'block'
                }`}
                style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center top' }}
              />

              {/* TEXT OVERLAY INPUT DIALOG */}
              {textPos && (
                <div 
                  className="absolute z-30 p-2.5 bg-slate-900 border border-indigo-500 rounded-2xl shadow-2xl flex gap-2 items-center"
                  style={{ top: textPos.y, left: Math.min(textPos.x, (containerRef.current?.clientWidth || 300) - 220) }}
                >
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Type note on paper..."
                    className="px-2.5 py-1.5 bg-slate-800 text-white text-xs rounded-xl border border-slate-700 outline-none w-44 font-medium"
                    autoFocus
                  />
                  <button
                    onClick={applyTextToCanvas}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => setTextPos(null)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

            </div>
            
            {/* CAPTION & TIP */}
            <div className="w-full mt-2 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>Zoom: {Math.round(zoomLevel * 100)}%</span>
              <span>💡 Marking tools (Red Pen, Ticks ✔, Crosses ✘, Stamps +1/+5) work directly on PDF & image pages</span>
            </div>

          </div>

          {/* RIGHT COLUMN: EVALUATION & SCORE CARD (lg:col-span-5) */}
          <div className="lg:col-span-5 p-6 bg-slate-50 flex flex-col justify-between overflow-y-auto space-y-6">
            
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
                  <Award className="w-5 h-5 text-rose-600" />
                  <span>Evaluation & Result Card</span>
                </h3>
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full uppercase tracking-wider font-mono ${
                  submission.isResultPublished 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {submission.isResultPublished ? 'Result Published' : 'Draft / Evaluating'}
                </span>
              </div>

              {/* AI SUCCESS NOTIFICATION BANNER */}
              {aiSuccessMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="font-medium">{aiSuccessMessage}</span>
                </div>
              )}

              {/* AI ERROR BANNER */}
              {aiError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* MARKS INPUT GRID */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Score Obtained *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={scoreObtained}
                      onChange={(e) => setScoreObtained(Number(e.target.value))}
                      className="w-24 px-2.5 py-1.5 text-lg font-black text-rose-600 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none font-mono"
                    />
                    <span className="text-slate-400 font-bold text-sm">/ {totalMarks}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Total Test Marks</label>
                  <input
                    type="number"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-lg font-black text-slate-800 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none font-mono"
                  />
                </div>

                <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
                  <label className="text-[11px] font-bold text-emerald-800 block mb-0.5">Correct Answers</label>
                  <input
                    type="number"
                    value={correctCount}
                    onChange={(e) => setCorrectCount(Number(e.target.value))}
                    className="w-full px-2 py-1 font-bold text-emerald-800 bg-white border border-emerald-300 rounded-lg text-sm font-mono"
                  />
                </div>

                <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200">
                  <label className="text-[11px] font-bold text-rose-800 block mb-0.5">Incorrect / Missed</label>
                  <input
                    type="number"
                    value={incorrectCount}
                    onChange={(e) => setIncorrectCount(Number(e.target.value))}
                    className="w-full px-2 py-1 font-bold text-rose-800 bg-white border border-rose-300 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              {/* TEACHER REMARKS & FEEDBACK IN BENGALI */}
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center justify-between">
                  <span>Detailed Teacher Remarks & Feedback (Bengali)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Visible to Student</span>
                </label>
                <textarea
                  value={adminFeedback}
                  onChange={(e) => setAdminFeedback(e.target.value)}
                  placeholder="পরীক্ষার্থীর উত্তরপত্রের উপর সামগ্রিক মন্তব্য, ভুলভ্রান্তি সংশোধন এবং উন্নতির পরামর্শ লিখুন..."
                  rows={4}
                  className="w-full p-3 bg-white border border-slate-300 rounded-2xl text-xs text-slate-800 focus:ring-2 focus:ring-rose-500 outline-none shadow-xs leading-relaxed font-sans"
                />
              </div>

              {/* QUESTION BREAKDOWN TABLE */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-800">Question-wise Breakdown</label>
                  <button
                    onClick={addBreakdownRow}
                    className="text-[11px] text-indigo-600 font-bold hover:underline flex items-center gap-0.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Question
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {questionBreakdown.map((row, idx) => (
                    <div key={idx} className="p-2.5 bg-white border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center text-xs">
                      <input
                        type="text"
                        value={row.questionNum}
                        onChange={(e) => updateBreakdownRow(idx, 'questionNum', e.target.value)}
                        className="col-span-3 px-2 py-1 border border-slate-200 rounded-lg font-bold text-slate-800 font-mono"
                        placeholder="Q1"
                      />
                      <div className="col-span-4 flex items-center gap-1">
                        <input
                          type="number"
                          value={row.marksObtained}
                          onChange={(e) => updateBreakdownRow(idx, 'marksObtained', Number(e.target.value))}
                          className="w-full px-1.5 py-1 border border-slate-200 rounded-lg font-black text-rose-600 font-mono text-center"
                        />
                        <span className="text-slate-400 font-bold">/</span>
                        <input
                          type="number"
                          value={row.maxMarks}
                          onChange={(e) => updateBreakdownRow(idx, 'maxMarks', Number(e.target.value))}
                          className="w-full px-1.5 py-1 border border-slate-200 rounded-lg text-slate-600 font-mono text-center"
                        />
                      </div>
                      <input
                        type="text"
                        value={row.comments}
                        onChange={(e) => updateBreakdownRow(idx, 'comments', e.target.value)}
                        className="col-span-4 px-2 py-1 border border-slate-200 rounded-lg text-slate-600 text-[11px]"
                        placeholder="Brief comment..."
                      />
                      <button
                        onClick={() => removeBreakdownRow(idx)}
                        className="col-span-1 text-slate-400 hover:text-rose-600 flex justify-center"
                        title="Remove question row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* ACTION FOOTER */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={() => handleSaveEvaluation(false)}
                disabled={isSaving}
                className="w-full sm:w-1/2 py-3 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-2xl text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>Save Draft</span>
              </button>

              <button
                onClick={() => handleSaveEvaluation(true)}
                disabled={isSaving}
                className="w-full sm:w-1/2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isSaving ? 'Publishing Result...' : 'Send & Publish Result'}</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
