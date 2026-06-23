import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DocumentTextIcon,
  ArrowPathIcon,
  CpuChipIcon,
  ClockIcon,
  ListBulletIcon,
  TagIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  SignalIcon,
  ChevronLeftIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import { documentsApi, ocrApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface Document {
  id: number;
  original_filename: string;
  status: string;
}

interface OCRBlock {
  text: string;
  confidence: number;
  bbox: number[][];
}

interface TableBlock {
  bbox: number[];
  confidence: number;
}

interface ModelResult {
  status: 'success' | 'error';
  time_taken_seconds?: number;
  block_count?: number;
  char_count?: number;
  blocks?: OCRBlock[];
  tables?: TableBlock[];
  error_message?: string;
}

interface AblationResponse {
  page_number: number;
  dimensions: { width: number; height: number };
  page_image?: string;
  results: {
    table_transformer: ModelResult;
    easyocr_only: ModelResult;
    nougat: ModelResult;
    surya: ModelResult;
  };
}

const STEPS = [
  { label: 'Initialization', minVal: 10 },
  { label: 'Table Transformer', minVal: 30 },
  { label: 'EasyOCR Output', minVal: 60 },
  { label: 'Nougat Math OCR', minVal: 80 },
  { label: 'Surya Layout', minVal: 90 },
  { label: 'Re-indexing Data', minVal: 100 },
];

const OcrAblation: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | ''>('');
  const [pageNumber, setPageNumber] = useState<number | 'all'>(1);
  const [pageCount, setPageCount] = useState<number>(0);
  const [device, setDevice] = useState<string>('cpu');
  const [availableDevices, setAvailableDevices] = useState<string[]>(['cpu']);
  const [isLoading, setIsLoading] = useState(false);
  const [ablationData, setAblationData] = useState<AblationResponse | null>(null);
  const [allPagesData, setAllPagesData] = useState<AblationResponse[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [statusText, setStatusText] = useState<string>('');

  const [tableModels, setTableModels] = useState<string[]>(() => {
    const saved = localStorage.getItem('ocr_table_models');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (!parsed.includes('easyocr')) parsed.push('easyocr');
          return parsed;
        }
      } catch (e) { console.error(e); }
    }
    return ['microsoft/table-transformer-detection', 'microsoft/table-transformer-structure-recognition', 'easyocr'];
  });
  const [selectedTableModel, setSelectedTableModel] = useState<string>('microsoft/table-transformer-detection');
  const [customModelName, setCustomModelName] = useState('');
  const [installDevice, setInstallDevice] = useState('cpu');
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => { localStorage.setItem('ocr_table_models', JSON.stringify(tableModels)); }, [tableModels]);
  useEffect(() => { loadDocuments(); loadDevices(); }, []);
  useEffect(() => {
    if (selectedDocId) fetchPageCount(Number(selectedDocId));
    else setPageCount(0);
    setPageNumber(1);
    setAblationData(null);
    setAllPagesData([]);
    setActivePageIndex(0);
  }, [selectedDocId]);

  const fetchPageCount = async (docId: number) => {
    try { const r = await documentsApi.getPageCount(docId); setPageCount(r.data.page_count); }
    catch { console.error('Failed to fetch page count'); }
  };

  const loadDevices = async () => {
    try { const r = await ocrApi.getDevices(); setAvailableDevices(r.data.devices); }
    catch { console.error('Failed to load devices'); }
  };

  const loadDocuments = async () => {
    try {
      const r = await documentsApi.list();
      const completed = r.data.filter((d: Document) => d.status === 'completed');
      setDocuments(completed);
      if (completed.length > 0) setSelectedDocId(completed[0].id);
    } catch { toast.error('Failed to load documents'); }
  };

  const handleInstallModel = async (e: React.FormEvent) => {
    e.preventDefault();
    const modelName = customModelName.trim();
    if (!modelName) return;
    setIsInstalling(true);
    const toastId = toast.loading(`Downloading "${modelName}" on ${installDevice.toUpperCase()}...`);
    try {
      const r = await ocrApi.installModel(modelName, installDevice);
      toast.success(r.data.message || `Installed "${modelName}".`, { id: toastId });
      if (!tableModels.includes(modelName)) setTableModels(prev => [...prev, modelName]);
      setSelectedTableModel(modelName);
      setCustomModelName('');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to install model', { id: toastId });
    } finally { setIsInstalling(false); }
  };

  const handleRunAblation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocId) { toast.error('Please select a document first'); return; }
    setIsLoading(true);
    setAblationData(null);
    setAllPagesData([]);
    setActivePageIndex(0);
    setProgress(0);
    setStatusText('Loading page and rendering image...');
    const toastId = toast.loading(`Running comparative OCR ablation on ${device.toUpperCase()}...`);

    try {
      const API_URL = process.env.REACT_APP_API_URL || '/api';
      const response = await fetch(`${API_URL}/ocr/ablate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ document_id: Number(selectedDocId), page_number: pageNumber, device, table_model: selectedTableModel }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to start ablation');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.progress !== undefined) setProgress(data.progress);
            if (data.status) setStatusText(data.status);
            if (data.error) throw new Error(data.error);
            if (data.data) {
              if (Array.isArray(data.data)) {
                setAllPagesData(data.data);
                setAblationData(data.data[0] || null);
                setActivePageIndex(0);
              } else {
                setAllPagesData([]);
                setAblationData(data.data);
                setActivePageIndex(0);
              }
              toast.success('Comparative OCR finished!', { id: toastId });
            }
          } catch (e: any) { if (e.message) throw e; }
        }
      }
    } catch (error: any) {
      toast.error(error.message || 'Ablation failed', { id: toastId });
    } finally {
      setIsLoading(false);
      setProgress(null);
      setStatusText('');
    }
  };

  /* ─── Model Result Card ─── */
  const renderModelResult = (name: string, result?: ModelResult) => {
    if (!result) return null;

    if (result.status === 'error') {
      return (
        <div className="flex flex-col h-[420px] rounded-2xl border overflow-hidden animate-fade-in-up"
          style={{ background: 'rgba(254,242,242,0.6)', borderColor: 'rgba(239,68,68,0.15)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b"
            style={{ borderColor: 'rgba(239,68,68,0.1)', background: 'rgba(254,242,242,0.4)' }}>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">OCR Model</p>
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide mt-0.5">{name}</h4>
            </div>
            <span className="badge-delayed flex items-center gap-1">
              <ExclamationCircleIcon className="w-3.5 h-3.5" />
              Unavailable
            </span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-4">
            <div className="h-16 w-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <CpuChipIcon className="w-8 h-8 text-red-300" />
            </div>
            <p className="text-xs font-extrabold text-red-600">Model Load Failed</p>
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed mt-2 max-w-[200px]">
              {result.error_message || 'Model weights not loaded or package not installed.'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-[420px] rounded-2xl border overflow-hidden animate-fade-in-up transition-all duration-200 hover:-translate-y-0.5"
        style={{ background: 'rgba(255,255,255,0.98)', borderColor: 'rgba(226,232,240,0.8)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(14,165,233,0.08), 0 2px 8px rgba(0,0,0,0.06)'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(0,0,0,0.04)'}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: 'rgba(226,232,240,0.8)', background: 'rgba(248,250,252,0.7)' }}>
          <div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">OCR Model</p>
            <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide mt-0.5">{name}</h4>
          </div>
          <span className="badge-landed flex items-center gap-1">
            <CheckCircleIcon className="w-3.5 h-3.5" />
            Success
          </span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 p-4 shrink-0">
          {[
            { icon: ClockIcon, label: 'Latency', val: `${result.time_taken_seconds}s`, color: '#0EA5E9' },
            { icon: ListBulletIcon, label: 'Text Blocks', val: result.block_count, color: '#14B8A6' },
            { icon: TagIcon, label: 'Characters', val: result.char_count, color: '#F59E0B' },
            { icon: DocumentTextIcon, label: 'Tables', val: result.tables?.length || 0, color: '#10B981' },
          ].map(({ icon: Icon, label, val, color }, i) => (
            <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl"
              style={{ background: 'rgba(248,250,252,0.8)', border: '1px solid rgba(226,232,240,0.6)' }}>
              <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: `${color}10`, border: `1px solid ${color}25` }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
                <p className="text-xs font-extrabold text-slate-700">{val}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Text preview */}
        <div className="flex-1 overflow-y-auto mx-4 mb-4 scroll-premium rounded-xl"
          style={{ background: 'rgba(248,250,252,0.6)', border: '1px solid rgba(226,232,240,0.6)' }}>
          <div className="p-3.5">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b"
              style={{ borderColor: 'rgba(226,232,240,0.6)' }}>
              Extracted Text Content
            </p>
            {result.blocks && result.blocks.length > 0 ? (
              <div className="space-y-2">
                {result.blocks.map((block, idx) => (
                  <p key={idx} className="text-[11px] text-slate-600 leading-relaxed pb-1.5 border-b last:border-0"
                    style={{ borderColor: 'rgba(226,232,240,0.4)' }}>
                    <span className="font-bold mr-1.5 px-1.5 py-0.5 rounded text-[9px]"
                      style={{ background: 'rgba(14,165,233,0.08)', color: '#0EA5E9' }}>
                      {Math.round(block.confidence * 100)}%
                    </span>
                    {block.text}
                  </p>
                ))}
              </div>
            ) : (
              <p className="italic text-slate-400 text-xs text-center pt-8">No text blocks extracted</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  /* ─── Select field style helper ─── */
  const selectClass = "w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#112240] border border-slate-200 dark:border-white/10 focus:outline-none transition-all duration-200 focus:border-sky-500/50 appearance-none cursor-pointer";

  return (
    <div className="flex-1 overflow-y-auto scroll-premium p-6 max-w-7xl mx-auto w-full bg-[#eaf0f6] dark:bg-[#070e1a]">

      {/* ── Page Header ── */}
      <div className="mb-6 animate-fade-in-up">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={() => navigate('/')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-sky-500 hover:border-sky-200 hover:scale-105"
            title="Back to Home Portal">
            <ChevronLeftIcon className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/10 dark:border-sky-500/20">
            <CpuChipIcon className="w-5 h-5" style={{ color: '#0EA5E9' }} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">OCR Model Ablation</h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              ATC Lab · Comparative Analysis
            </p>
          </div>
          {/* Live status pill & theme toggle */}
          <div className="ml-auto flex items-center gap-3">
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
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
              <div className="gate-dot-green" />
              <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">ATC Ready</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-500 font-medium max-w-xl mt-2 leading-relaxed ml-12">
          Compare the performance and end-to-end extraction outputs of multiple layout detection and OCR models side-by-side.
        </p>
        {/* Runway accent line */}
        <div className="mt-4 h-px runway-dashes opacity-30" />
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT SIDEBAR ── */}
        <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">

          {/* Document List */}
          <div className="rounded-2xl border overflow-hidden animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm">
            <div className="px-4 py-3.5 border-b flex items-center justify-between border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#0d2137]/30">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Flight Manifest</p>
                <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mt-0.5">
                  Documents ({documents.length})
                </h3>
              </div>
              <SignalIcon className="w-4 h-4" style={{ color: '#0EA5E9' }} />
            </div>

            <div className="overflow-y-auto scroll-premium max-h-[340px] p-3 space-y-1.5">
              {documents.length === 0 ? (
                <div className="py-10 flex flex-col items-center text-center px-4">
                  <DocumentTextIcon className="w-8 h-8 mb-2 animate-pulse" style={{ color: 'rgba(14,165,233,0.2)' }} />
                  <p className="text-[11px] font-semibold text-slate-400 italic leading-relaxed">
                    No completed documents. Upload files in the Document Library first.
                  </p>
                </div>
              ) : (
                documents.map(doc => {
                  const isSelected = selectedDocId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => !isLoading && setSelectedDocId(doc.id)}
                      disabled={isLoading}
                      className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-2.5 group relative hover:bg-slate-100/50 dark:hover:bg-white/5 ${isSelected
                          ? 'bg-sky-500/10 dark:bg-sky-500/15 border-sky-500/30 dark:border-sky-500/40 text-sky-500 dark:text-sky-400 font-bold'
                          : 'border-slate-200/60 dark:border-white/5 text-slate-700 dark:text-slate-300'
                        }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-3 bottom-3 w-0.5 rounded-r-full"
                          style={{ background: 'linear-gradient(180deg, #06B6D4, #0EA5E9)' }} />
                      )}
                      <DocumentTextIcon className="w-4 h-4 shrink-0" style={{ color: isSelected ? '#0EA5E9' : '#CBD5E1' }} />
                      <div className="overflow-hidden flex-1">
                        <p className="text-xs font-semibold truncate">
                          {doc.original_filename}
                        </p>
                        <p className="text-[9px] text-slate-400 font-medium mt-0.5">ID: {doc.id}</p>
                      </div>
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#0EA5E9' }} />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Install Custom Model */}
          <div className="rounded-2xl border overflow-hidden animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm" style={{ animationDelay: '100ms' }}>
            <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#0d2137]/30">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Model Registry</p>
              <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mt-0.5 flex items-center gap-1.5">
                <CpuChipIcon className="w-3.5 h-3.5" style={{ color: '#0EA5E9' }} />
                Install Custom Model
              </h3>
            </div>
            <div className="p-4">
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-4">
                Specify any Hugging Face object detection / table model repo ID to download and cache locally.
              </p>
              <form onSubmit={handleInstallModel} className="space-y-3">
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Model Repo ID
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. facebook/detr-resnet-50"
                    value={customModelName}
                    onChange={e => setCustomModelName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 bg-slate-50 dark:bg-[#112240] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-250 focus:border-sky-500/50"
                    disabled={isInstalling}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Target Device
                  </label>
                  <select value={installDevice} onChange={e => setInstallDevice(e.target.value)}
                    className={selectClass} disabled={isInstalling}>
                    <option value="cpu">CPU (Intel / AMD)</option>
                    <option value="cuda" disabled={!availableDevices.includes('cuda')}>
                      CUDA GPU{!availableDevices.includes('cuda') && ' (N/A)'}
                    </option>
                    <option value="mps" disabled={!availableDevices.includes('mps')}>
                      MPS Apple Silicon{!availableDevices.includes('mps') && ' (N/A)'}
                    </option>
                  </select>
                </div>
                <button type="submit" disabled={isInstalling || !customModelName.trim()}
                  className="btn-primary w-full py-2.5 text-xs rounded-xl disabled:opacity-40">
                  {isInstalling
                    ? <><ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /><span>Installing...</span></>
                    : <><ArrowPathIcon className="w-3.5 h-3.5" /><span>Install Model</span></>}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Main Workspace ── */}
        <div className="flex-1 w-full space-y-5 overflow-hidden">

          {selectedDocId ? (
            <>
              {/* Control Panel (ATC Terminal) */}
              <div className="rounded-2xl border overflow-hidden animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm">
                <div className="px-5 py-3.5 border-b flex items-center gap-2 border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#0d2137]/30"
                >
                  <div className="gate-dot-blue" />
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ATC Control Panel</p>
                  <div className="ml-auto font-mono text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {documents.find(d => d.id === selectedDocId)?.original_filename || '—'}
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex flex-col md:flex-row gap-4 items-end">

                    {/* Page selection */}
                    <div className="flex-1 min-w-[110px]">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                        Page Selection
                      </label>
                      <select value={pageNumber} onChange={e => { const v = e.target.value; setPageNumber(v === 'all' ? 'all' : Number(v)); }}
                        className={selectClass} disabled={isLoading}>
                        {pageCount > 0 ? (
                          <>
                            <option value="all">All Pages ({pageCount})</option>
                            {Array.from({ length: pageCount }, (_, i) => (
                              <option key={i + 1} value={i + 1}>Page {i + 1}</option>
                            ))}
                          </>
                        ) : <option value="1">Page 1</option>}
                      </select>
                    </div>

                    {/* Table model */}
                    <div className="flex-1 min-w-[180px]">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                        Table / Layout Model
                      </label>
                      <select value={selectedTableModel} onChange={e => setSelectedTableModel(e.target.value)}
                        className={selectClass} disabled={isLoading}>
                        {tableModels.map(m => (
                          <option key={m} value={m}>
                            {m === 'microsoft/table-transformer-detection' ? 'Table Transformer Det (Default)'
                              : m === 'microsoft/table-transformer-structure-recognition' ? 'Table Transformer Struct'
                                : m === 'easyocr' ? 'EasyOCR Only (Non-Table / No Tables)'
                                  : m}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Device */}
                    <div className="flex-1 min-w-[130px]">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                        Compute Device
                      </label>
                      <select value={device} onChange={e => setDevice(e.target.value)}
                        className={selectClass} disabled={isLoading}>
                        <option value="cpu">CPU (Intel / AMD)</option>
                        <option value="cuda" disabled={!availableDevices.includes('cuda')}>
                          CUDA (NVIDIA GPU){!availableDevices.includes('cuda') && ' — N/A'}
                        </option>
                        <option value="mps" disabled={!availableDevices.includes('mps')}>
                          MPS (Apple Silicon){!availableDevices.includes('mps') && ' — N/A'}
                        </option>
                      </select>
                    </div>

                    {/* Run button */}
                    <button type="button" onClick={handleRunAblation} disabled={isLoading}
                      className="btn-primary px-6 py-2.5 text-xs rounded-xl shrink-0 disabled:opacity-40">
                      {isLoading
                        ? <><ArrowPathIcon className="w-4 h-4 animate-spin" /><span>Running...</span></>
                        : <><CpuChipIcon className="w-4 h-4" /><span>Run Ablation</span></>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Progress Tracker */}
              {progress !== null && (
                <div className="rounded-2xl border overflow-hidden animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-sky-500/30 dark:border-sky-500/20 shadow-md">
                  <div className="px-5 py-4 border-b flex items-center justify-between border-sky-500/20 dark:border-sky-500/10 bg-sky-500/5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ablation Engine</p>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{statusText}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black" style={{ color: '#0EA5E9' }}>{progress}%</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                        Step {progress < 30 ? 1 : progress < 60 ? 2 : progress < 80 ? 3 : progress < 90 ? 4 : progress < 100 ? 5 : 6} / 6
                      </span>
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    {/* Progress bar */}
                    <div className="w-full h-2 rounded-full overflow-hidden mb-5 progress-aviation">
                      <div className="progress-aviation-bar h-full" style={{ width: `${progress}%` }} />
                    </div>
                    {/* Steps grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {STEPS.map((step, idx) => {
                        const isCompleted = progress > step.minVal || (progress === 100 && step.minVal === 100);
                        const isActive = progress === step.minVal;
                        return (
                          <div key={idx}
                            className={`flex flex-col p-2.5 rounded-xl border transition-all duration-200 ${isCompleted
                                ? 'bg-emerald-500/5 border-emerald-500/20'
                                : isActive
                                  ? 'bg-sky-500/5 dark:bg-sky-500/10 border-sky-500/30 dark:border-sky-500/40 animate-pulse'
                                  : 'bg-slate-50 dark:bg-[#112240]/40 border-slate-200/80 dark:border-white/5'
                              }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[9px] font-black uppercase tracking-wider"
                                style={{ color: isCompleted ? '#10B981' : isActive ? '#0EA5E9' : '#94A3B8' }}>
                                Step {idx + 1}
                              </span>
                              {isCompleted
                                ? <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-500" />
                                : isActive
                                  ? <ArrowPathIcon className="w-3.5 h-3.5 text-sky-500 animate-spin" />
                                  : <div className="w-2.5 h-2.5 rounded-full border-2 border-slate-300" />}
                            </div>
                            <span className="text-[10px] font-bold tracking-tight truncate"
                              style={{ color: isCompleted ? '#059669' : isActive ? '#0284C7' : '#CBD5E1' }}>
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Results Grid */}
              {ablationData ? (
                <div className="space-y-5 animate-fade-in-up">
                  {/* Results header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ablation Output</p>
                      <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mt-0.5">
                        Comparative OCR Results — Page {ablationData.page_number}
                      </h3>
                    </div>
                    <span className="text-[9px] font-bold px-3 py-1.5 rounded-full"
                      style={{ background: 'rgba(14,165,233,0.06)', color: '#0EA5E9', border: '1px solid rgba(14,165,233,0.15)' }}>
                      {ablationData.dimensions.width} × {ablationData.dimensions.height} px
                    </span>
                  </div>

                  {/* Multi-page nav */}
                  {allPagesData.length > 1 && (
                    <div className="rounded-xl border p-4 flex flex-col gap-2 bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10"
                    >
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                        Navigate Pages ({allPagesData.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {allPagesData.map((pData, idx) => (
                          <button key={idx} type="button"
                            onClick={() => { setActivePageIndex(idx); setAblationData(pData); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${idx === activePageIndex
                                ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white shadow-sm'
                                : 'bg-slate-50 dark:bg-[#112240] border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                              }`}
                          >
                            Page {pData.page_number}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Page preview + model grid */}
                  <div className="flex flex-col xl:flex-row gap-5 items-start">
                    {/* Original PDF */}
                    <div className="w-full xl:w-72 shrink-0 rounded-2xl border overflow-hidden xl:sticky xl:top-4 bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm"
                    >
                      <div className="px-4 py-3.5 border-b flex items-center justify-between border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#0d2137]/30"
                      >
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Source Document</p>
                          <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mt-0.5">Original Page Preview</h4>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(14,165,233,0.06)', color: '#0EA5E9', border: '1px solid rgba(14,165,233,0.15)' }}>
                          P. {ablationData.page_number}
                        </span>
                      </div>
                      <div className="flex items-center justify-center bg-slate-50 min-h-[280px] p-3 group"
                        style={{ minHeight: '280px' }}>
                        {ablationData.page_image ? (
                          <img
                            src={`data:image/png;base64,${ablationData.page_image}`}
                            alt={`Page ${ablationData.page_number}`}
                            className="max-h-full max-w-full object-contain rounded-lg shadow-sm border transition-transform duration-300 group-hover:scale-[1.03]"
                            style={{ borderColor: 'rgba(226,232,240,0.6)' }}
                          />
                        ) : (
                          <span className="text-xs text-slate-400 italic">No preview rendered</span>
                        )}
                      </div>
                    </div>

                    {/* Model cards grid */}
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                      {renderModelResult('Table Transformer (Default)', ablationData.results.table_transformer)}
                      {renderModelResult('EasyOCR (No Table Detection)', ablationData.results.easyocr_only)}
                      {renderModelResult('Nougat Math / Table OCR', ablationData.results.nougat)}
                      {renderModelResult('Surya OCR Layout', ablationData.results.surya)}
                    </div>
                  </div>
                </div>
              ) : (
                !isLoading && (
                  <div className="rounded-2xl border py-24 text-center animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm"
                  >
                    <div className="h-16 w-16 rounded-2xl flex items-center justify-center mx-auto mb-5 bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/10 dark:border-sky-500/20"
                    >
                      <CpuChipIcon className="w-8 h-8" style={{ color: 'rgba(14,165,233,0.25)' }} />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200 tracking-wide">No Ablation Run Yet</h3>
                    <p className="text-xs text-slate-400 mt-2 max-w-xs mx-auto font-medium leading-relaxed">
                      Select page parameters and device above, then click "Run Ablation" to trigger comparative model testing.
                    </p>
                  </div>
                )
              )}
            </>
          ) : (
            <div className="rounded-2xl border py-32 text-center animate-fade-in-up bg-white/95 dark:bg-[#0c1e38]/95 border-slate-200/80 dark:border-white/10 shadow-sm"
            >
              <div className="relative w-20 h-20 mx-auto mb-6">
                <div className="absolute inset-0 rounded-full border border-sky-400/10 animate-radar-ring" />
                <div className="absolute inset-2 rounded-full border border-sky-400/08 animate-radar-ring" style={{ animationDelay: '0.8s' }} />
                <div className="h-full w-full flex items-center justify-center rounded-full bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/10 dark:border-sky-500/20"
                >
                  <CpuChipIcon className="w-9 h-9" style={{ color: 'rgba(14,165,233,0.25)' }} />
                </div>
              </div>
              <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200 tracking-wide">No Document Selected</h3>
              <p className="text-xs text-slate-400 mt-2 max-w-xs mx-auto font-medium leading-relaxed">
                Select a completed PDF document from the flight manifest to begin comparative OCR analysis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OcrAblation;
