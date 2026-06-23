import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DocumentTextIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  ArrowPathIcon,
  EyeIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  CloudArrowUpIcon,
  ExclamationCircleIcon,
  ChevronLeftIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import { documentsApi, ocrApi, API_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface Document {
  id: number;
  original_filename: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  file_size?: number;
  page_count?: number;
  created_at?: string;
}

interface OcrPageData {
  page: number;
  text: string;
  blocks?: { text: string; confidence: number }[];
}

const STATUS_CONFIG = {
  completed: { label: 'LANDED', dotClass: 'gate-dot-green', textClass: 'badge-landed' },
  processing: { label: 'IN TRANSIT', dotClass: 'gate-dot-amber', textClass: 'badge-inflight' },
  pending: { label: 'BOARDING', dotClass: 'gate-dot-blue', textClass: 'badge-pending' },
  failed: { label: 'CANCELLED', dotClass: 'gate-dot-red', textClass: 'badge-delayed' },
};

const fmt = (n: number) => n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${(n / 1024).toFixed(0)} KB`;

const Documents: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [ocrData, setOcrData] = useState<OcrPageData[] | null>(null);
  const [isLoadingOcr, setIsLoadingOcr] = useState(false);
  const [activePage, setActivePage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTableModel, setSelectedTableModel] = useState<string>('microsoft/table-transformer-detection');
  const [selectedDevice, setSelectedDevice] = useState<string>('cpu');
  const [availableDevices, setAvailableDevices] = useState<string[]>(['cpu']);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const loadDocs = useCallback(async () => {
    try { const r = await documentsApi.list(); setDocuments(r.data); }
    catch { toast.error('Failed to load documents'); }
    finally { setIsLoading(false); }
  }, []);

  const loadDevices = useCallback(async () => {
    try {
      const r = await ocrApi.getDevices();
      setAvailableDevices(r.data.devices);
      if (r.data.devices.includes('cuda')) {
        setSelectedDevice('cuda');
      } else if (r.data.devices.includes('mps')) {
        setSelectedDevice('mps');
      }
    } catch { console.error('Failed to load devices'); }
  }, []);

  useEffect(() => {
    loadDocs();
    loadDevices();
    const interval = setInterval(loadDocs, 15000);
    return () => clearInterval(interval);
  }, [loadDocs, loadDevices]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); if (!dropRef.current?.contains(e.relatedTarget as Node)) setIsDragging(false); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type === 'application/pdf');
    if (!files.length) { toast.error('Please drop PDF files only.'); return; }
    handleUpload(files);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleUpload(Array.from(e.target.files));
  };

  const handleUpload = async (files: File[]) => {
    setIsUploading(true);
    setUploadProgress(0);
    const toastId = toast.loading(`Uploading ${files.length} file(s)...`);
    try {
      for (let i = 0; i < files.length; i++) {
        await documentsApi.upload(files[i], selectedTableModel, selectedDevice);
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }
      toast.success(`${files.length} file(s) uploaded!`, { id: toastId });
      await loadDocs();
    } catch { toast.error('Upload failed. Please try again.', { id: toastId }); }
    finally { setIsUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Remove "${name}" from the library?`)) return;
    try {
      await documentsApi.delete(id);
      toast.success('Document removed.');
      if (selectedDoc?.id === id) { setSelectedDoc(null); setOcrData(null); }
      await loadDocs();
    } catch { toast.error('Failed to delete document.'); }
  };

  const handleViewOcr = async (doc: Document) => {
    // Open the original PDF in a new tab
    const token = localStorage.getItem('token');
    const pdfUrl = `${API_URL}/documents/${doc.id}/pdf?token=${token}`;
    window.open(pdfUrl, '_blank');

    setSelectedDoc(doc);
    setOcrData(null);
    setActivePage(0);
    setIsLoadingOcr(true);
    try {
      const r = await documentsApi.getOcr(doc.id);
      setOcrData(r.data.pages || []);
    } catch { toast.error('Failed to load OCR data.'); }
    finally { setIsLoadingOcr(false); }
  };

  const filtered = documents.filter(d =>
    d.original_filename.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#eaf0f6] dark:bg-[#070e1a]">

      {/* ── Top Bar ── */}
      <div className="px-6 py-4 shrink-0 flex items-center justify-between border-b backdrop-blur-md bg-white/95 dark:bg-[#070e1a]/95 border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-sky-500 hover:border-sky-200 hover:scale-105"
            title="Back to Home Portal">
            <ChevronLeftIcon className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-base font-extrabold text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <DocumentTextIcon className="w-5 h-5" style={{ color: '#0EA5E9' }} />
              Document Library
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
              {documents.length} Documents · AAI Knowledge Vault
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search documents..."
              className="pl-9 pr-4 py-2 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 w-[200px] bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 focus:border-sky-500/50 dark:focus:border-sky-500/50 focus:ring-4 focus:ring-sky-500/10 focus:bg-white dark:focus:bg-[#112240]"
            />
          </div>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
            style={{
              borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(14,165,233,0.2)',
              color: theme === 'dark' ? '#F59E0B' : '#0EA5E9',
              background: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(14,165,233,0.03)',
            }}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <SunIcon className="w-4 h-4 text-amber-400" />
            ) : (
              <MoonIcon className="w-4 h-4 text-sky-500" />
            )}
          </button>
          <button onClick={loadDocs}
            className="p-2 rounded-xl border text-slate-400 hover:text-sky-500 hover:border-sky-200 transition-all bg-white dark:bg-[#112240] border-slate-200/80 dark:border-white/10"
            title="Refresh">
            <ArrowPathIcon className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all hover:scale-105 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #0EA5E9, #06B6D4)', boxShadow: '0 4px 12px rgba(14,165,233,0.25)' }}>
            <ArrowUpTrayIcon className="w-4 h-4" />
            <span>Upload</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".pdf" multiple onChange={handleFileChange} className="hidden" />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left: Upload + Table ── */}
        <div className="flex-1 flex flex-col overflow-hidden p-6 gap-4 min-w-0">

          {/* Settings Bar */}
          <div className="shrink-0 p-4 rounded-2xl border bg-white/70 dark:bg-[#112240]/40 border-slate-200/80 dark:border-white/10 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-4 items-center">
              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                  Layout & Table Analyzer
                </label>
                <select
                  value={selectedTableModel}
                  onChange={e => setSelectedTableModel(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#112240] border border-slate-200 dark:border-white/10 focus:outline-none transition-all duration-200 focus:border-sky-500/50 appearance-none cursor-pointer"
                >
                  <option value="microsoft/table-transformer-detection">Table Transformer + EasyOCR (Default)</option>
                  <option value="easyocr">EasyOCR Only (Non-Table / No Tables)</option>
                  <option value="surya">Surya Layout (Layout-Aware)</option>
                  <option value="nougat">Nougat (Math / Scientific)</option>
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                  Compute Device
                </label>
                <select
                  value={selectedDevice}
                  onChange={e => setSelectedDevice(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#112240] border border-slate-200 dark:border-white/10 focus:outline-none transition-all duration-200 focus:border-sky-500/50 appearance-none cursor-pointer"
                >
                  <option value="cpu">CPU (Intel / AMD)</option>
                  {availableDevices.includes('cuda') && <option value="cuda">CUDA (NVIDIA GPU)</option>}
                  {availableDevices.includes('mps') && <option value="mps">MPS (Apple Silicon)</option>}
                </select>
              </div>
            </div>
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider hidden sm:block">
              ⚡ Ingestion Profile
            </div>
          </div>

          {/* Upload Zone */}
          <div ref={dropRef} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`shrink-0 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 py-8 relative overflow-hidden ${isDragging
                ? 'scale-[1.01] bg-sky-500/5 dark:bg-sky-500/10 border-sky-500'
                : 'hover:scale-[1.005] bg-white/70 dark:bg-[#112240]/40 border-sky-500/30 dark:border-sky-500/20 hover:border-sky-500/50'
              }`}
          >
            {isUploading ? (
              <>
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3"
                  style={{ background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(14,165,233,0.2)' }}>
                  <ArrowUpTrayIcon className="w-7 h-7 animate-bounce" style={{ color: '#0EA5E9' }} />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-3">Uploading & indexing...</p>
                <div className="w-48 h-1.5 rounded-full overflow-hidden progress-aviation">
                  <div className="progress-aviation-bar h-full" style={{ width: `${uploadProgress}%` }} />
                </div>
                <span className="text-[10px] font-bold mt-1.5" style={{ color: '#0EA5E9' }}>{uploadProgress}%</span>
              </>
            ) : (
              <>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 transition-all duration-300 ${isDragging ? 'scale-110' : ''}`}
                  style={{ background: isDragging ? 'rgba(14,165,233,0.15)' : 'rgba(14,165,233,0.06)', border: `1px solid ${isDragging ? 'rgba(14,165,233,0.4)' : 'rgba(14,165,233,0.15)'}` }}>
                  <CloudArrowUpIcon className="w-7 h-7" style={{ color: '#0EA5E9' }} />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isDragging ? 'Release to deploy documents' : 'Drag & drop PDFs, or click to browse'}
                </p>
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tracking-wide">
                  PDF format only · Each file will be processed and indexed
                </p>
              </>
            )}
          </div>

          {/* FIDS-style Table */}
          <div className="flex-1 overflow-hidden flex flex-col rounded-2xl border bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm">
            {/* Table header */}
            <div className="grid grid-cols-12 px-5 py-3 text-[9px] font-black uppercase tracking-widest border-b border-slate-200/80 dark:border-white/10 text-slate-400 dark:text-slate-550">
              <div className="col-span-1" />
              <div className="col-span-5">Filename</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1">Pages</div>
              <div className="col-span-1">Size</div>
              <div className="col-span-2">Actions</div>
            </div>

            {/* Rows */}
            <div className="flex-1 overflow-y-auto scroll-premium">
              {isLoading ? (
                <div className="py-16 flex flex-col items-center gap-3">
                  <div className="relative w-10 h-10">
                    <div className="absolute inset-0 rounded-full border-2 border-sky-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-sky-500 animate-spin" />
                  </div>
                  <p className="text-xs text-slate-400 font-medium">Loading document manifest...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-20 flex flex-col items-center text-center px-6">
                  <div className="h-16 w-16 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: 'rgba(14,165,233,0.05)', border: '1px solid rgba(14,165,233,0.1)' }}>
                    <DocumentTextIcon className="w-8 h-8" style={{ color: 'rgba(14,165,233,0.3)' }} />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-700 tracking-wide">
                    {searchTerm ? 'No Matching Documents' : 'Hangar is Empty'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed font-medium max-w-xs">
                    {searchTerm ? 'Try a different search term.' : 'Upload your first PDF circular to start indexing the AAI knowledge base.'}
                  </p>
                </div>
              ) : (
                filtered.map((doc, idx) => {
                  const statusCfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pending;
                  return (
                    <div key={doc.id}
                      className="fids-row grid grid-cols-12 items-center px-5 py-3.5 animate-fade-in-up"
                      style={{ animationDelay: `${idx * 40}ms` }}>
                      {/* Gate indicator */}
                      <div className="col-span-1 flex items-center justify-center">
                        <div className={statusCfg.dotClass} />
                      </div>
                      {/* Filename */}
                      <div className="col-span-5 flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/10 dark:border-sky-500/20">
                          <DocumentTextIcon className="w-4 h-4" style={{ color: '#0EA5E9' }} />
                        </div>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate tracking-wide">{doc.original_filename}</span>
                      </div>
                      {/* Status badge */}
                      <div className="col-span-2">
                        <span className={statusCfg.textClass}>
                          {statusCfg.label}
                        </span>
                      </div>
                      {/* Pages */}
                      <div className="col-span-1">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{doc.page_count ?? '—'}</span>
                      </div>
                      {/* Size */}
                      <div className="col-span-1">
                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                          {doc.file_size ? fmt(doc.file_size) : '—'}
                        </span>
                      </div>
                      {/* Actions */}
                      <div className="col-span-2 flex items-center gap-2">
                        {doc.status === 'completed' && (
                          <button onClick={() => handleViewOcr(doc)}
                            className="p-1.5 rounded-lg border text-slate-400 hover:text-sky-500 hover:border-sky-300 hover:bg-sky-500/10 border-slate-200/80 dark:border-white/10 transition-all"
                            title="View Document">
                            <EyeIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {doc.status === 'processing' && (
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded-full border-2 border-amber-300/40 border-t-amber-400 animate-spin" />
                            <span className="text-[9px] text-amber-500 font-bold uppercase">Processing</span>
                          </div>
                        )}
                        <button onClick={() => handleDelete(doc.id, doc.original_filename)}
                          className="p-1.5 rounded-lg border text-slate-400 hover:text-red-500 hover:border-red-300 hover:bg-red-500/10 border-slate-200/80 dark:border-white/10 transition-all"
                          title="Delete">
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* ── Right: OCR Viewer ── */}
        {selectedDoc && (
          <div className="w-[380px] shrink-0 flex flex-col border-l overflow-hidden animate-slide-in-right bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10">
            {/* Viewer header */}
            <div className="px-5 py-4 border-b flex items-center justify-between bg-white dark:bg-[#0d2137]/40 border-slate-200/80 dark:border-white/10">
              <div className="flex-1 min-w-0">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">OCR Extraction</p>
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">{selectedDoc.original_filename}</h3>
              </div>
              <button onClick={() => { setSelectedDoc(null); setOcrData(null); }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-white/5 transition-all ml-3">
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Page tabs */}
            {ocrData && ocrData.length > 0 && (
              <div className="px-4 py-2 flex gap-1.5 flex-wrap border-b border-slate-200/60 dark:border-white/10">
                {ocrData.map((p, idx) => (
                  <button key={idx} onClick={() => setActivePage(idx)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${activePage === idx
                        ? 'bg-sky-500 border-sky-500 text-white shadow-sm'
                        : 'bg-sky-500/5 dark:bg-sky-500/10 border-sky-500/10 dark:border-sky-500/20 text-sky-500 dark:text-sky-400 hover:bg-sky-500/15'
                      }`}
                  >
                    P. {p.page}
                  </button>
                ))}
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 scroll-premium">
              {isLoadingOcr ? (
                <div className="h-full flex flex-col items-center justify-center gap-3">
                  <div className="relative w-10 h-10">
                    <div className="absolute inset-0 rounded-full border-2 border-sky-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-sky-500 animate-spin" />
                  </div>
                  <p className="text-xs text-slate-400 font-medium">Extracting text content...</p>
                </div>
              ) : ocrData && ocrData.length > 0 ? (
                <div className="space-y-3 animate-fade-in-up">
                  {ocrData[activePage]?.blocks ? (
                    ocrData[activePage].blocks!.map((block, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl animate-fade-in-up border bg-slate-50/80 dark:bg-[#112240]/40 border-slate-200/60 dark:border-white/5"
                        style={{ animationDelay: `${idx * 30}ms` }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Block {idx + 1}</span>
                          <span className="text-[9px] font-black px-2 py-0.5 rounded"
                            style={{ background: 'rgba(16,185,129,0.1)', color: '#10B981' }}>
                            {(block.confidence * 100).toFixed(0)}% Confidence
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed">{block.text}</p>
                      </div>
                    ))
                  ) : (
                    <pre className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-mono rounded-xl p-4 border bg-slate-50/80 dark:bg-[#112240]/40 border-slate-200/60 dark:border-white/5">
                      {ocrData[activePage]?.text || 'No text extracted.'}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <ExclamationCircleIcon className="w-10 h-10 mb-3" style={{ color: 'rgba(14,165,233,0.2)' }} />
                  <p className="text-sm font-extrabold text-slate-600">No OCR data available</p>
                  <p className="text-xs text-slate-400 mt-1 font-medium">The document may still be processing.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Documents;
