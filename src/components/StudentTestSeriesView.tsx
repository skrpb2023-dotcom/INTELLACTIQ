import React, { useState, useRef, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Upload, 
  Camera, 
  CheckCircle2, 
  Clock, 
  Eye, 
  Lock, 
  Sparkles, 
  Award, 
  FileCheck, 
  X, 
  Search,
  Filter,
  AlertCircle,
  ExternalLink,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon
} from 'lucide-react';
import { TestSeriesPaper, StudentTestSubmission, Subject } from '../types';
import { compressDataUrl, stitchImagesToSingleDataUrl } from '../utils/imageCompressor';

import { SafePdfViewer } from './SafePdfViewer';

interface StudentTestSeriesViewProps {
  studentName: string;
  studentDeviceId?: string;
  studentSessionId?: string;
  subjects: Subject[];
  testPapers: TestSeriesPaper[];
  submissions: StudentTestSubmission[];
  onSubmitAnswerSheet: (submission: Omit<StudentTestSubmission, 'id'>) => Promise<void>;
}

interface UploadedPage {
  id: string;
  url: string;
  fileName: string;
  fileType: 'pdf' | 'image';
}

const PdfDocumentViewerModal: React.FC<{
  title: string;
  url: string;
  type?: string;
  onClose: () => void;
}> = ({ title, url, type, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl h-[88vh]">
        <SafePdfViewer
          url={url}
          title={title}
          type={type}
          onClose={onClose}
        />
      </div>
    </div>
  );
};

export const StudentTestSeriesView: React.FC<StudentTestSeriesViewProps> = ({
  studentName,
  studentDeviceId,
  studentSessionId,
  subjects,
  testPapers,
  submissions,
  onSubmitAnswerSheet
}) => {
  const [activeTab, setActiveTab] = useState<'test_papers' | 'test_solutions' | 'submit' | 'results'>('test_papers');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Submission Form State (Supports Multi-page up to 15 pages)
  const [selectedTestId, setSelectedTestId] = useState<string>(testPapers[0]?.id || '');
  const [uploadedPages, setUploadedPages] = useState<UploadedPage[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [previewingImageUrl, setPreviewingImageUrl] = useState<string | null>(null);

  // Result View Modal State
  const [viewingResult, setViewingResult] = useState<StudentTestSubmission | null>(null);
  const [viewingPaperUrl, setViewingPaperUrl] = useState<{ title: string; url: string; type?: string } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filter test papers
  const filteredPapers = testPapers.filter(paper => {
    const matchesSubject = selectedSubject === 'all' || paper.subjectId === selectedSubject;
    const matchesSearch = paper.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          paper.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  // Filter student's own submissions
  const mySubmissions = submissions.filter(sub => {
    const isNameMatch = sub.studentName.trim().toLowerCase() === studentName.trim().toLowerCase();
    const isDeviceMatch = studentDeviceId && sub.studentDeviceId === studentDeviceId;
    return isNameMatch || isDeviceMatch;
  });

  const getSubjectName = (subId: string) => {
    const s = subjects.find(sub => sub.id === subId);
    return s ? s.name : subId.toUpperCase();
  };

  // Handle multiple file select (up to 15 images or PDFs)
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (uploadedPages.length + files.length > 15) {
      alert(`You can upload a maximum of 15 pages/files per submission. (Current: ${uploadedPages.length}, Selected: ${files.length})`);
    }

    const allowedFiles = files.slice(0, 15 - uploadedPages.length);
    const newPages: UploadedPage[] = [];

    for (const file of allowedFiles) {
      const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
      if (isPdf && file.size > 850000) {
        alert(`PDF file "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds 800 KB. Please select a smaller PDF.`);
        continue;
      }

      const rawUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (evt) => resolve(evt.target?.result as string);
        reader.readAsDataURL(file);
      });

      let finalUrl = rawUrl;
      if (!isPdf) {
        finalUrl = await compressDataUrl(rawUrl);
      }

      newPages.push({
        id: `page_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        url: finalUrl,
        fileName: file.name,
        fileType: isPdf ? 'pdf' : 'image'
      });
    }

    setUploadedPages((prev) => [...prev, ...newPages]);
    if (e.target) e.target.value = '';
  };

  // Camera handling for sequential multi-page capture
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      alert('Could not access camera. Please upload image files instead.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    if (uploadedPages.length >= 15) {
      alert('Maximum 15 pages reached.');
      stopCamera();
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const compressed = await compressDataUrl(dataUrl);

      setUploadedPages((prev) => [
        ...prev,
        {
          id: `cam_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          url: compressed,
          fileName: `Page ${prev.length + 1} (Camera)`,
          fileType: 'image'
        }
      ]);
    }
  };

  // Page reordering and removal handlers
  const movePageUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...uploadedPages];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    setUploadedPages(updated);
  };

  const movePageDown = (index: number) => {
    if (index >= uploadedPages.length - 1) return;
    const updated = [...uploadedPages];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    setUploadedPages(updated);
  };

  const removePage = (id: string) => {
    setUploadedPages(prev => prev.filter(p => p.id !== id));
  };

  // Submit Answer Sheet
  const handleSubmitAnswerSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId || uploadedPages.length === 0) {
      alert('Please select a test paper and attach at least one answer sheet photo or PDF.');
      return;
    }

    const testPaper = testPapers.find(t => t.id === selectedTestId);
    if (!testPaper) return;

    setIsSubmitting(true);
    try {
      let mainAnswerSheetUrl = uploadedPages[0].url;
      const isAllImages = uploadedPages.every(p => p.fileType === 'image');

      if (uploadedPages.length > 1 && isAllImages) {
        // Stitch all page images vertically into a unified high-res document
        mainAnswerSheetUrl = await stitchImagesToSingleDataUrl(uploadedPages.map(p => p.url));
      }

      const pageUrls = uploadedPages.map(p => p.url);
      const primaryType = uploadedPages.some(p => p.fileType === 'pdf') ? 'pdf' : 'image';

      const newSubmission: Omit<StudentTestSubmission, 'id'> = {
        testId: testPaper.id,
        testName: testPaper.testName,
        subjectId: testPaper.subjectId,
        studentName: studentName.trim() || 'Aspirant',
        studentDeviceId,
        studentSessionId,
        answerSheetUrl: mainAnswerSheetUrl,
        answerSheetFileType: primaryType,
        answerSheetPages: pageUrls,
        pageCount: uploadedPages.length,
        submittedAt: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
        status: 'submitted',
        totalMarks: testPaper.totalMarks,
        isResultPublished: false
      };

      await onSubmitAnswerSheet(newSubmission);
      setSubmitSuccess(true);
      setUploadedPages([]);
      setTimeout(() => {
        setSubmitSuccess(false);
        setActiveTab('results');
      }, 1500);
    } catch (err) {
      console.error('Submission error:', err);
      alert('Failed to submit answer sheet. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Navigation Sub-Header */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck className="w-6 h-6 text-rose-600" />
            Handwritten Test Series & Evaluation Hub
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Download Mock Tests, submit your handwritten answer sheets, and view teacher/AI evaluations.
          </p>
        </div>

        {/* 4 Distinct Top Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('test_papers')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'test_papers' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Test Papers (PDF)
          </button>

          <button
            onClick={() => setActiveTab('test_solutions')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'test_solutions' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            2. Test Solutions (PDF)
          </button>
          
          <button
            onClick={() => setActiveTab('submit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'submit' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Upload className="w-4 h-4" />
            3. Submit Answer Sheet
          </button>

          <button
            onClick={() => setActiveTab('results')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'results' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Award className="w-4 h-4" />
            4. My Results
            {mySubmissions.filter(s => s.isResultPublished).length > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: Test Papers (PDF) */}
      {activeTab === 'test_papers' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search test papers by title..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Test Papers Grid */}
          {filteredPapers.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-700">No Test Papers Available</h3>
              <p className="text-xs text-slate-400 mt-1">Check back later for new test question paper uploads from your teachers.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPapers.map(paper => (
                <div key={paper.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        {getSubjectName(paper.subjectId)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        Max Marks: {paper.totalMarks}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">{paper.testName}</h3>
                    {paper.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{paper.description}</p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-2">Added on {paper.createdAt}</p>
                  </div>

                  {/* Question Paper Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setViewingPaperUrl({ title: paper.testName + ' (Question Paper)', url: paper.testPaperUrl, type: paper.testPaperFileType })}
                      className="w-full py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                    >
                      <Eye className="w-4 h-4" />
                      View / Download Test Paper (PDF)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Test Solutions (PDF) */}
      {activeTab === 'test_solutions' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search official solutions by test title..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Test Solutions Grid */}
          {filteredPapers.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
              <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-700">No Solutions Available</h3>
              <p className="text-xs text-slate-400 mt-1">Check back after test completion when solutions are published by your teachers.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPapers.map(paper => (
                <div key={paper.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {getSubjectName(paper.subjectId)}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        paper.isSolutionPublished && paper.solutionPaperUrl ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {paper.isSolutionPublished && paper.solutionPaperUrl ? 'Solution Released' : 'Solution Pending'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">{paper.testName}</h3>
                    {paper.solutionText && (
                      <p className="text-xs text-slate-600 mt-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200/60 line-clamp-2">
                        💡 Key Notes: {paper.solutionText}
                      </p>
                    )}
                  </div>

                  {/* Solution Paper Action */}
                  <div className="pt-3 border-t border-slate-100">
                    {paper.isSolutionPublished && paper.solutionPaperUrl ? (
                      <button
                        onClick={() => setViewingPaperUrl({ title: paper.testName + ' (Official Solution Key)', url: paper.solutionPaperUrl!, type: paper.solutionPaperFileType })}
                        className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        <Download className="w-4 h-4" />
                        View / Download Solution (PDF)
                      </button>
                    ) : (
                      <div className="w-full py-2.5 px-3 bg-slate-100 text-slate-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-200 cursor-not-allowed">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        Solution Locked by Administration
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Submit Answer Sheet */}
      {activeTab === 'submit' && (
        <div className="max-w-2xl mx-auto bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-5 h-5 text-rose-600" />
              Submit Your Handwritten Answer Sheet
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select the test paper name and upload photos or PDF of your handwritten work.
            </p>
          </div>

          {submitSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Answer sheet submitted successfully! Redirecting to your results tracker...</span>
            </div>
          )}

          <form onSubmit={handleSubmitAnswerSheet} className="space-y-5">
            {/* Test Selection */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Select Test Paper Series</label>
              <select
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                required
                className="w-full p-3 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
              >
                {testPapers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.testName} ({getSubjectName(t.subjectId)} - Max Marks: {t.totalMarks})
                  </option>
                ))}
              </select>
            </div>

            {/* Camera / Multi-file Attachment Options */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Attach Answer Sheet (Multiple Photos or PDFs - Up to 15 Pages)
                </label>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                  {uploadedPages.length} / 15 Pages Attached
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadedPages.length >= 15}
                  className="py-3 px-4 border-2 border-dashed border-rose-200 hover:border-rose-500 bg-rose-50/50 hover:bg-rose-50 rounded-xl text-rose-700 font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  Select Files / Photos (Multiple)
                </button>

                <button
                  type="button"
                  onClick={startCamera}
                  disabled={uploadedPages.length >= 15}
                  className="py-3 px-4 border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 rounded-xl text-indigo-700 font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  Capture with Camera
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* Live Camera Feed for Sequential Page Snapping */}
              {isCameraActive && (
                <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col items-center gap-3 mb-4 shadow-lg">
                  <div className="w-full flex justify-between items-center text-white text-xs font-semibold px-1">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Live Camera View
                    </span>
                    <span>Pages Captured: {uploadedPages.length} / 15</span>
                  </div>
                  <video ref={videoRef} autoPlay playsInline className="w-full max-h-64 object-contain bg-black rounded-xl border border-slate-700" />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      Snap Page {uploadedPages.length + 1}
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl text-xs font-semibold transition"
                    >
                      Done / Close Camera
                    </button>
                  </div>
                </div>
              )}

              {/* Thumbnail Grid & Preview List of All Uploaded Pages */}
              {uploadedPages.length > 0 && (
                <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-rose-600" />
                      Attached Answer Sheet Pages ({uploadedPages.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedPages([])}
                      className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold"
                    >
                      Clear All Pages
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto p-1">
                    {uploadedPages.map((page, index) => (
                      <div
                        key={page.id}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-2 hover:border-slate-300 transition"
                      >
                        <div className="flex items-center gap-2 overflow-hidden flex-1">
                          {page.fileType === 'pdf' ? (
                            <div className="w-10 h-10 bg-rose-100 rounded-lg flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-rose-600" />
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPreviewingImageUrl(page.url)}
                              className="relative group shrink-0"
                            >
                              <img
                                src={page.url}
                                alt={`Page ${index + 1}`}
                                className="w-12 h-12 object-cover rounded-lg border border-slate-200"
                              />
                              <div className="absolute inset-0 bg-slate-900/40 rounded-lg opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                <Eye className="w-3.5 h-3.5 text-white" />
                              </div>
                            </button>
                          )}

                          <div className="overflow-hidden">
                            <span className="text-[11px] font-bold text-rose-600 block">
                              Page {index + 1} of {uploadedPages.length}
                            </span>
                            <span className="text-xs font-semibold text-slate-700 truncate block">
                              {page.fileName}
                            </span>
                          </div>
                        </div>

                        {/* Reorder and Delete Controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => movePageUp(index)}
                            disabled={index === 0}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30"
                            title="Move Page Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePageDown(index)}
                            disabled={index === uploadedPages.length - 1}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30"
                            title="Move Page Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePage(page.id)}
                            className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition"
                            title="Remove Page"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || uploadedPages.length === 0}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-rose-600/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Submitting Answer Sheet...' : `Submit Answer Sheet (${uploadedPages.length} Pages)`}
            </button>
          </form>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewingImageUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white p-2 rounded-2xl max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl">
            <button
              onClick={() => setPreviewingImageUrl(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-900/70 hover:bg-slate-900 text-white rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewingImageUrl} alt="Full Preview" className="max-w-full max-h-[80vh] object-contain rounded-xl" />
          </div>
        </div>
      )}

      {/* TAB 3: My Results Tracker */}
      {activeTab === 'results' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Submitted Tests for: <span className="text-rose-600">{studentName}</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              Total Submissions: {mySubmissions.length}
            </span>
          </div>

          {mySubmissions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-700">No Submissions Found</h3>
              <p className="text-xs text-slate-400 mt-1">You haven't submitted any answer sheets yet. Go to the "Submit Answer Sheet" tab to start.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {mySubmissions.map(sub => (
                <div key={sub.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-bold text-slate-900">{sub.testName}</h4>
                      <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                        sub.status === 'checked' 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}>
                        {sub.status === 'checked' ? 'Checked & Evaluated' : 'Under Evaluation'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Submitted on {sub.submittedAt}
                    </p>
                  </div>

                  {sub.isResultPublished ? (
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-500 block">Final Score</span>
                        <span className="text-lg font-black text-rose-600">{sub.scoreObtained} / {sub.totalMarks}</span>
                      </div>

                      <button
                        onClick={() => setViewingResult(sub)}
                        className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow transition flex items-center gap-1.5"
                      >
                        <Award className="w-4 h-4" />
                        View Result
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-amber-600 text-xs font-semibold bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                      <Clock className="w-4 h-4 animate-spin" />
                      Answer sheet under review by teacher
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Result Detail Modal */}
      {viewingResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-rose-600" />
                  Test Evaluation Report: {viewingResult.testName}
                </h3>
                <p className="text-xs text-slate-500">
                  Student: {viewingResult.studentName} • Evaluated on {viewingResult.evaluatedAt || viewingResult.submittedAt}
                </p>
              </div>
              <button
                onClick={() => setViewingResult(null)}
                className="p-2 text-slate-400 hover:text-slate-800 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score Banner */}
            <div className="p-6 bg-gradient-to-br from-rose-600 to-indigo-700 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-200">Your Test Performance</span>
                <div className="text-3xl font-black mt-1">
                  {viewingResult.scoreObtained} <span className="text-lg font-semibold text-rose-200">/ {viewingResult.totalMarks} Marks</span>
                </div>
                <p className="text-xs text-rose-100 mt-1">
                  Percentage: {Math.round(((viewingResult.scoreObtained || 0) / (viewingResult.totalMarks || 1)) * 100)}%
                </p>
              </div>

              <div className="flex gap-3 text-center">
                <div className="px-4 py-2 bg-white/10 backdrop-blur rounded-xl border border-white/20">
                  <span className="text-[10px] text-rose-200 block uppercase font-semibold">Correct</span>
                  <span className="text-lg font-bold text-emerald-300">{viewingResult.correctCount || 0}</span>
                </div>
                <div className="px-4 py-2 bg-white/10 backdrop-blur rounded-xl border border-white/20">
                  <span className="text-[10px] text-rose-200 block uppercase font-semibold">Incorrect</span>
                  <span className="text-lg font-bold text-rose-300">{viewingResult.incorrectCount || 0}</span>
                </div>
              </div>
            </div>

            {/* Feedback Remarks */}
            {viewingResult.adminFeedback && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                <h4 className="text-xs font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Teacher Evaluation Feedback (শিক্ষকের বিশেষ পর্যবেক্ষণ)
                </h4>
                <p className="text-xs text-amber-950 leading-relaxed font-medium whitespace-pre-line">
                  {viewingResult.adminFeedback}
                </p>
              </div>
            )}

            {/* Question Breakdown Table */}
            {viewingResult.questionBreakdown && viewingResult.questionBreakdown.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">Question-by-Question Marks Breakdown</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 text-slate-700 font-bold">
                      <tr>
                        <th className="p-2.5">Q. No.</th>
                        <th className="p-2.5">Marks</th>
                        <th className="p-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {viewingResult.questionBreakdown.map((q, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-800">{q.questionNum}</td>
                          <td className="p-2.5 font-bold text-rose-600">{q.marksObtained} / {q.maxMarks}</td>
                          <td className="p-2.5 text-slate-600">{q.comments}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Button to view Evaluated Answer Sheet */}
            {viewingResult.evaluatedAnswerSheetUrl && (
              <div className="pt-2">
                <button
                  onClick={() => setViewingPaperUrl({
                    title: `${viewingResult.testName} - Evaluated Answer Sheet`,
                    url: viewingResult.evaluatedAnswerSheetUrl!
                  })}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow"
                >
                  <Eye className="w-4 h-4 text-rose-400" />
                  View Checked Answer Sheet with Red Pen Annotations
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Document Viewer Modal */}
      {viewingPaperUrl && (
        <PdfDocumentViewerModal
          title={viewingPaperUrl.title}
          url={viewingPaperUrl.url}
          type={viewingPaperUrl.type}
          onClose={() => setViewingPaperUrl(null)}
        />
      )}

    </div>
  );
};
