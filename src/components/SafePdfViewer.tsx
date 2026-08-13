import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  ExternalLink, 
  AlertCircle, 
  FileText, 
  Loader2,
  X
} from 'lucide-react';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
}

interface SafePdfViewerProps {
  url: string;
  title?: string;
  type?: string;
  onClose?: () => void;
  className?: string;
}

export const SafePdfViewer: React.FC<SafePdfViewerProps> = ({
  url,
  title = 'Document Preview',
  type,
  onClose,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isImageDataUrl = url.startsWith('data:image/');
  const isPdfDataUrl = url.startsWith('data:application/pdf');

  const isPdf = !isImageDataUrl && (
    isPdfDataUrl ||
    (url.startsWith('data:') 
      ? false 
      : (type === 'pdf' || url.toLowerCase().split('?')[0].endsWith('.pdf'))
    )
  );

  // Load PDF document safely
  useEffect(() => {
    if (!isPdf || !url) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    const loadPdfDoc = async () => {
      try {
        let pdfProxy: pdfjsLib.PDFDocumentProxy;

        if (url.startsWith('data:')) {
          const base64Data = url.split(',')[1] || url;
          const binaryStr = window.atob(base64Data);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          pdfProxy = await pdfjsLib.getDocument({ data: bytes }).promise;
        } else {
          try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const arrayBuffer = await response.arrayBuffer();
            pdfProxy = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
          } catch {
            pdfProxy = await pdfjsLib.getDocument({ url, withCredentials: false }).promise;
          }
        }

        if (isMounted) {
          setPdfDoc(pdfProxy);
          setNumPages(pdfProxy.numPages);
          setCurrentPage(1);
          setIsLoading(false);
        }
      } catch (err: any) {
        console.error('SafePdfViewer load error:', err);
        if (isMounted) {
          setError(err?.message || 'Failed to parse PDF document.');
          setIsLoading(false);
        }
      }
    };

    loadPdfDoc();

    return () => {
      isMounted = false;
    };
  }, [url, isPdf]);

  // Render page when page/zoom/rotation changes
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;

    let isCancelled = false;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled) return;

        const baseViewport = page.getViewport({ scale: 1.0 });
        const containerWidth = Math.min(containerRef.current?.clientWidth || 800, 850);
        const fitScale = (containerWidth / baseViewport.width) * zoomLevel;
        const viewport = page.getViewport({ scale: fitScale, rotation });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: ctx,
          viewport
        }).promise;
      } catch (err) {
        console.error('Error rendering PDF page on canvas:', err);
      }
    };

    render();

    return () => {
      isCancelled = true;
    };
  }, [pdfDoc, currentPage, zoomLevel, rotation]);

  const handleOpenNewTab = () => {
    if (url.startsWith('data:')) {
      try {
        const arr = url.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/pdf';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const bUrl = URL.createObjectURL(blob);
        window.open(bUrl, '_blank');
      } catch {
        window.open(url, '_blank');
      }
    } else {
      window.open(url, '_blank');
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}.${isPdf ? 'pdf' : 'png'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className={`flex flex-col h-full bg-slate-950 text-white overflow-hidden rounded-2xl border border-slate-800 ${className}`}>
      
      {/* HEADER CONTROLS */}
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 overflow-hidden">
          <FileText className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-xs font-bold text-slate-200 truncate max-w-xs">{title}</span>
        </div>

        {/* CONTROLS */}
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center bg-slate-800 rounded-xl p-1 text-xs font-mono">
            <button
              onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.25))}
              className="p-1 hover:text-white rounded hover:bg-slate-700"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-bold text-[11px] min-w-[40px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel(z => Math.min(3.0, z + 0.25))}
              className="p-1 hover:text-white rounded hover:bg-slate-700"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Rotate */}
          {isPdf && (
            <button
              onClick={() => setRotation(r => (r + 90) % 360)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition"
              title="Rotate 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Page Navigation */}
          {isPdf && numPages > 1 && (
            <div className="flex items-center bg-slate-800 rounded-xl px-2 py-1 text-xs font-mono gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-0.5 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold">
                {currentPage}/{numPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}
                disabled={currentPage >= numPages}
                className="p-0.5 hover:text-white disabled:opacity-30"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Open / Download */}
          <button
            onClick={handleOpenNewTab}
            className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1"
            title="Open in New Window"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open</span>
          </button>

          <button
            onClick={handleDownload}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition"
            title="Download Document"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* CANVAS / CONTENT AREA */}
      <div 
        ref={containerRef} 
        className="flex-1 overflow-auto p-4 flex items-center justify-center relative min-h-[450px]"
      >
        {isLoading && (
          <div className="flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-8 h-8 text-rose-500 animate-spin" />
            <span className="text-xs font-mono font-bold">Rendering Document...</span>
          </div>
        )}

        {error && (
          <div className="text-center p-6 bg-slate-900 border border-slate-800 rounded-2xl max-w-sm space-y-3">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white font-display">PDF Preview Error</h4>
              <p className="text-xs text-slate-400">{error}</p>
            </div>
            <button
              onClick={handleOpenNewTab}
              className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open PDF in Full Window</span>
            </button>
          </div>
        )}

        {!isLoading && !error && isPdf && (
          <canvas
            ref={canvasRef}
            className="shadow-2xl rounded-xl border border-slate-800 bg-white max-w-full transition-transform duration-200"
          />
        )}

        {!isLoading && !error && !isPdf && (
          <img
            src={url}
            alt={title}
            className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-2xl transition-transform duration-200"
            style={{ transform: `scale(${zoomLevel})` }}
          />
        )}
      </div>

    </div>
  );
};
