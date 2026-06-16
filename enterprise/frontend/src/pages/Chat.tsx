import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  PaperAirplaneIcon,
  DocumentTextIcon,
  PlusIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
  CpuChipIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import { chatApi, conversationsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import logo from '../assets/logo.svg';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ text: string; source: string; page: string; score: number }>;
}

const CHAT_MODELS = [
  { id: 'llama3.2', name: 'Llama 3.2', size: '3B', color: '#F59E0B', desc: 'Fast general-purpose instruction' },
  { id: 'deepseek-r1:1.5b', name: 'DeepSeek R1', size: '1.5B', color: '#8B5CF6', desc: 'Advanced reasoning and logic' },
  { id: 'qwen2.5:7b', name: 'Qwen 2.5', size: '7B', color: '#06B6D4', desc: 'Rich multilingual assistant' },
  { id: 'rnj-1-instruct', name: 'RnJ-1 Instruct', size: '8B', color: '#0EA5E9', desc: 'Sovereign math proof solver' },
  { id: 'gemma-4', name: 'Gemma 4', size: '31B', color: '#10B981', desc: 'Airspace compliance expert' },
  { id: 'sarvam-2b', name: 'Sarvam', size: '2B', color: '#EC4899', desc: 'Indic native translation specialist' },
];

const TABLE_MODELS = [
  { id: 'microsoft/table-transformer-detection', name: 'Table Transformer', tag: 'Default' },
  { id: 'easyocr', name: 'EasyOCR', tag: 'Fast' },
  { id: 'nougat', name: 'Nougat', tag: 'Math' },
  { id: 'surya', name: 'Surya OCR', tag: 'Layout' },
];

/* ─── Thinking Block ─────────────────────────────────── */
const ThinkingBlock: React.FC<{ thinking: string; isStillThinking: boolean }> = ({ thinking, isStillThinking }) => {
  const [isOpen, setIsOpen] = useState(true);
  useEffect(() => { if (isStillThinking) setIsOpen(true); }, [isStillThinking]);

  return (
    <details className="mb-4 group/think" open={isOpen}
      onToggle={e => setIsOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer select-none list-none uppercase tracking-widest outline-none transition-colors duration-150">
        <span className="relative flex h-2 w-2">
          {isStillThinking && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-450 dark:bg-sky-400 opacity-75"></span>
          )}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isStillThinking ? 'bg-sky-500' : 'bg-slate-400 dark:bg-slate-650'}`}></span>
        </span>
        {isStillThinking ? 'Thinking Process...' : 'Thought Process'}
        <ChevronDownIcon className="w-3.5 h-3.5 transition-transform duration-200 group-open/think:rotate-180" />
      </summary>
      <div className="mt-2.5 p-4 rounded-xl text-xs leading-relaxed italic whitespace-pre-line font-mono bg-slate-900/90 dark:bg-slate-950/80 border border-slate-800/80 dark:border-white/5 text-slate-300 dark:text-slate-300 shadow-inner">
        {thinking}
      </div>
    </details>
  );
};

/* ─── Main Chat Component ─────────────────────────────── */
const Chat: React.FC = () => {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadingModel, setDownloadingModel] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Array<{ id: number; title: string }>>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => localStorage.getItem('chat-sidebar-collapsed') === 'true'
  );
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});
  const [selectedChatModel, setSelectedChatModel] = useState(
    () => localStorage.getItem('selected-chat-model') || 'llama3.2'
  );
  const [selectedTableModel, setSelectedTableModel] = useState(
    () => localStorage.getItem('selected-table-model') || 'microsoft/table-transformer-detection'
  );
  const [isChatModelOpen, setIsChatModelOpen] = useState(false);
  const [isTableModelOpen, setIsTableModelOpen] = useState(false);
  const [thinkingMode, setThinkingMode] = useState<'on' | 'off' | 'auto'>(
    () => (localStorage.getItem('chat_thinking_mode') as 'on' | 'off' | 'auto') || 'auto'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);

  useEffect(() => { localStorage.setItem('chat_thinking_mode', thinkingMode); }, [thinkingMode]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const convId = conversationId ? parseInt(conversationId) : undefined;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.model-dropdown-container')) {
        setIsChatModelOpen(false);
        setIsTableModelOpen(false);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  const handleChatModelChange = (id: string) => { setSelectedChatModel(id); localStorage.setItem('selected-chat-model', id); setIsChatModelOpen(false); };
  const handleTableModelChange = (id: string) => { setSelectedTableModel(id); localStorage.setItem('selected-table-model', id); setIsTableModelOpen(false); };
  const toggleSidebar = () => setIsSidebarCollapsed(p => { const n = !p; localStorage.setItem('chat-sidebar-collapsed', String(n)); return n; });
  const toggleSources = (id: number) => setExpandedSources(p => ({ ...p, [id]: !p[id] }));

  const sampleQuestions = [
    'What are the compliance requirements in circulars?',
    'Summarize guidelines on financial disclosures.',
    'Explain audit instructions from the documents.',
  ];

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => { if (convId) loadConversation(convId); else setMessages([]); }, [convId]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streamingMessage]);

  const loadConversations = async () => {
    try { const r = await conversationsApi.list(); setConversations(r.data); }
    catch { console.error('Failed to load conversations'); }
  };
  const loadConversation = async (id: number) => {
    try { const r = await conversationsApi.get(id); setMessages(r.data.messages || []); }
    catch { toast.error('Failed to load conversation'); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);
    setStreamingMessage('');

    const tempUserMsg: Message = { id: Date.now(), role: 'user', content: userMessage };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      let fullResponse = '';
      await chatApi.send(userMessage, convId, undefined, chunk => {
        fullResponse += chunk;
        if (fullResponse.includes('[PULL_START:')) {
          const sm = fullResponse.match(/\[PULL_START:([^\]]+)\]/);
          if (sm) { setDownloadingModel(sm[1]); if (downloadProgress === null) setDownloadProgress(0); }
          const pm = [...fullResponse.matchAll(/\[PULL_PROGRESS:(\d+)\]/g)];
          if (pm.length) setDownloadProgress(parseInt(pm[pm.length - 1][1]));
          if (fullResponse.includes('[PULL_ERROR:')) {
            setDownloadingModel(null); setDownloadProgress(null);
            const em = fullResponse.match(/\[PULL_ERROR:([^\]]+)\]/);
            const msg = em ? `Failed to pull model: ${em[1]}` : 'Failed to pull model';
            toast.error(msg); setStreamingMessage(msg);
          } else if (fullResponse.includes('[PULL_END]')) {
            setDownloadingModel(null); setDownloadProgress(null);
            setStreamingMessage(fullResponse.replace(/\[PULL_START:[^\]]+\]/g, '').replace(/\[PULL_PROGRESS:\d+\]/g, '').replace(/\[PULL_END\]/g, '').replace(/\[PULL_ERROR:[^\]]+\]/g, ''));
          } else { setStreamingMessage('Model download in progress...'); }
        } else { setStreamingMessage(fullResponse); }
      }, selectedChatModel, thinkingMode);

      let cleaned = fullResponse
        .replace(/\[PULL_START:[^\]]+\]/g, '')
        .replace(/\[PULL_PROGRESS:\d+\]/g, '')
        .replace(/\[PULL_END\]/g, '')
        .replace(/\[PULL_ERROR:[^\]]+\]/g, '');
      if (fullResponse.includes('[PULL_ERROR:')) {
        const em = fullResponse.match(/\[PULL_ERROR:([^\]]+)\]/);
        cleaned = em ? `Failed to pull model: ${em[1]}` : 'Failed to pull model';
      }

      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', content: cleaned }]);
      setStreamingMessage('');

      if (!convId) {
        await loadConversations();
        const r = await conversationsApi.list();
        if (r.data[0]) navigate(`/chat/${r.data[0].id}`);
      } else { await loadConversation(convId); }
    } catch { toast.error('Failed to get response'); }
    finally { setIsLoading(false); }
  };

  const createNewChat = () => { navigate('/chat'); setMessages([]); };

  const parseThinking = (content: string) => {
    const thinkRegex = /<think>([\s\S]*?)<\/think>/;
    let match = content.match(thinkRegex);
    if (match) return { thinking: match[1].trim(), response: content.replace(thinkRegex, '').trim(), isStillThinking: false };
    const altRegex = /THOUGHT:\s*([\s\S]*?)(?:RESPONSE:|$)/i;
    match = content.match(altRegex);
    if (match) {
      const thinking = match[1].trim();
      const ri = content.toUpperCase().indexOf('RESPONSE:');
      const isStillThinking = ri === -1;
      return { thinking, response: isStillThinking ? '' : content.substring(ri + 9).trim(), isStillThinking };
    }
    const oi = content.indexOf('<think>');
    if (oi !== -1) return { thinking: content.substring(oi + 7).trim(), response: '', isStillThinking: true };
    const ai = content.toUpperCase().indexOf('THOUGHT:');
    if (ai !== -1 && content.toUpperCase().indexOf('RESPONSE:') === -1)
      return { thinking: content.substring(ai + 8).trim(), response: '', isStillThinking: true };
    return { thinking: null, response: content, isStillThinking: false };
  };

  const handleCopyToClipboard = (text: string, id: number) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    toast.success('Response copied to clipboard');
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const filteredConversations = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /* ─── Dropdown Menu helper ─── */
  const DropdownMenu = ({
    items,
    selected,
    onSelect,
    label
  }: {
    items: { id: string; name: string; size?: string; color?: string; tag?: string }[];
    selected: string;
    onSelect: (id: string) => void;
    label: string
  }) => (
    <div className="absolute bottom-full left-0 mb-3 w-64 rounded-2xl py-2 z-50 animate-scale-in border overflow-hidden bg-white dark:bg-[#0d1f36] border-slate-200 dark:border-white/10 shadow-2xl backdrop-blur-xl">
      <p className="px-4 py-2 text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-white/5 mb-1.5">{label}</p>
      <div className="max-h-[380px] overflow-y-auto scroll-premium">
        {items.map(m => (
          <button key={m.id} type="button" onClick={() => onSelect(m.id)}
            className={`w-full text-left px-4 py-2.5 text-xs font-bold flex items-center justify-between transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-white/5 ${selected === m.id ? 'text-sky-600 dark:text-sky-400 bg-sky-500/5 dark:bg-sky-500/10' : 'text-slate-650 dark:text-slate-350'
              }`}>
            <div className="flex flex-col gap-0.5">
              <span className="font-extrabold text-slate-800 dark:text-slate-200">{m.name}</span>
              {m.size && <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">{m.size} Parameter Size</span>}
            </div>
            {selected === m.id ? (
              <span className="w-2 h-2 rounded-full bg-sky-500" />
            ) : m.color ? (
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-1 overflow-hidden bg-slate-50 dark:bg-[#070e1a] text-slate-800 dark:text-slate-200 transition-colors duration-300 font-outfit">

      {/* ──── CHAT SIDEBAR ──── */}
      <aside className={`flex flex-col h-full z-10 border-r transition-all duration-300 bg-white/95 dark:bg-[#091526]/90 border-slate-200/60 dark:border-white/5 backdrop-blur-lg ${isSidebarCollapsed ? 'w-0 overflow-hidden border-r-0' : 'w-[300px] shrink-0'}`}>

        {/* Sidebar Actions */}
        <div className="p-4 border-b border-slate-200/50 dark:border-white/5 flex items-center gap-2">
          <button onClick={createNewChat}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white transition-all duration-200 hover:scale-[1.02] active:scale-95 group shadow-md shadow-sky-500/10 bg-gradient-to-r from-sky-500 to-cyan-500">
            <PlusIcon className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
            <span>New Chat</span>
          </button>
          <button onClick={toggleSidebar}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all shrink-0">
            <ChevronLeftIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Search chat history..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/5 rounded-xl py-2 pl-9 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all duration-200"
            />
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scroll-premium min-w-[280px]">
          <p className="px-3 text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Recent Sessions</p>
          <div className="space-y-1">
            {filteredConversations.map((conv, idx) => (
              <button key={conv.id} onClick={() => navigate(`/chat/${conv.id}`)}
                className={`w-full text-left px-3.5 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 border animate-slide-in-left group ${convId === conv.id
                  ? 'bg-sky-500/10 dark:bg-sky-500/15 border-sky-500/25 dark:border-sky-500/20'
                  : 'bg-transparent border-transparent'
                  }`}
                style={{ animationDelay: `${idx * 40}ms` }}
                onMouseEnter={e => { if (convId !== conv.id) (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.02)'; }}
                onMouseLeave={e => { if (convId !== conv.id) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
                <ChatBubbleLeftRightIcon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" style={{ color: convId === conv.id ? '#0EA5E9' : '#94A3B8' }} />
                <p className={`text-xs font-bold truncate flex-1 tracking-wide transition-colors ${convId === conv.id
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                  }`}>
                  {conv.title}
                </p>
              </button>
            ))}
          </div>

          {filteredConversations.length === 0 && (
            <div className="text-center py-12">
              <ChatBubbleLeftRightIcon className="w-8 h-8 text-slate-200 dark:text-slate-800 mx-auto mb-2" />
              <p className="text-xs text-slate-400 dark:text-slate-600 italic">No matching sessions</p>
            </div>
          )}
        </div>
      </aside>

      {/* ──── MAIN CHAT AREA ──── */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative min-w-0">

        {/* ── Top Bar ── */}
        <div className="px-6 py-4 flex items-center justify-between shrink-0 bg-white/85 dark:bg-[#070e1a]/85 border-b border-slate-200/60 dark:border-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {isSidebarCollapsed && (
              <button onClick={toggleSidebar}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-all mr-1">
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => navigate('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs font-bold border-slate-200 dark:border-white/10 text-slate-650 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:border-sky-200 dark:hover:border-sky-550/30 hover:scale-105"
              title="Back to Home Portal">
              <ChevronLeftIcon className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div className="h-8 w-8 flex items-center justify-center bg-sky-500/8 dark:bg-sky-500/12 rounded-xl p-1.5 border border-sky-500/15">
              <img src={logo} className="h-6 w-auto object-contain" alt="AAI" />
            </div>
            <div className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-450 dark:bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </div>
            <div>
              <p className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-wide uppercase">AAI Intelligent Assistant</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                {CHAT_MODELS.find(m => m.id === selectedChatModel)?.name || 'Default Model'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
            {convId && (
              <button onClick={() => loadConversation(convId)}
                className="p-2.5 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-all"
                title="Reload chat">
                <ArrowPathIcon className="w-4.5 h-4.5" />
              </button>
            )}
          </div>
        </div>

        {/* ── Messages Feed ── */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 scroll-premium">
          {messages.length === 0 && !streamingMessage && (
            <div className="max-w-2xl mx-auto py-16 px-4 flex flex-col items-center text-center animate-fade-in">

              {/* Welcome Badge */}
              <div className="relative mb-6 animate-scale-in">
                <div className="h-20 w-20 flex items-center justify-center rounded-2xl border p-3.5 shadow-lg bg-sky-500/8 dark:bg-sky-500/12 border-sky-500/20 dark:border-sky-500/10">
                  <img src={logo} className="h-12 w-auto object-contain" alt="AAI" />
                </div>
                <div className="absolute -inset-2.5 rounded-2xl border border-sky-500/10 animate-radar-ring" />
                <span className="absolute -top-2 -right-2 px-2.5 py-0.5 text-[8px] font-black tracking-widest uppercase text-white rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 shadow-md shadow-sky-500/20">
                  Live
                </span>
              </div>

              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight animate-fade-in-up" style={{ animationDelay: '100ms' }}>
                AAI Intelligent Assistant
              </h2>
              <p className="text-[10px] font-black text-sky-600 dark:text-sky-400 tracking-widest uppercase mt-1.5 mb-3 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                Sovereign Knowledge Engine
              </p>
              <p className="text-sm text-slate-650 dark:text-slate-350 max-w-md leading-relaxed mb-8 animate-fade-in-up font-medium" style={{ animationDelay: '300ms' }}>
                Ready to search and synthesize answers from all indexed Airports Authority of India circulars and documents.
              </p>

              <div className="grid grid-cols-1 gap-3.5 w-full max-w-md">
                {sampleQuestions.map((q, i) => (
                  <button key={i} onClick={() => setInput(q)}
                    className="w-full text-left px-5 py-4 rounded-2xl transition-all duration-200 group flex items-center justify-between animate-fade-in-up bg-white dark:bg-[#112240]/40 border border-slate-200/60 dark:border-white/5 shadow-sm hover:border-sky-500/30 hover:shadow-md hover:shadow-sky-500/5 hover:-translate-y-0.5"
                    style={{ animationDelay: `${400 + i * 100}ms` }}>
                    <span className="text-xs font-bold text-slate-705 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100 tracking-wide transition-colors">{q}</span>
                    <span className="text-sky-500 dark:text-sky-450 font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-4px] group-hover:translate-x-0 transition-transform">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Render historical messages */}
          {messages.map(msg => (
            <div key={msg.id}
              className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end animate-slide-in-right' : 'justify-start animate-fade-in-up'}`}>

              {msg.role === 'assistant' && (
                <div className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm border bg-sky-500/8 dark:bg-sky-500/12 border-sky-500/15">
                  <SparklesIcon className="w-5 h-5 text-sky-500" />
                </div>
              )}

              <div className="relative group/msg max-w-[75%]">
                <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'}>
                  {msg.role === 'user' ? (
                    <p className="font-semibold tracking-wide text-sm">{msg.content}</p>
                  ) : (() => {
                    const clean = msg.content
                      .replace(/\[PULL_START:[^\]]+\]/g, '')
                      .replace(/\[PULL_PROGRESS:\d+\]/g, '')
                      .replace(/\[PULL_END\]/g, '');
                    let display = clean;
                    if (msg.content.includes('[PULL_ERROR:')) {
                      const em = msg.content.match(/\[PULL_ERROR:([^\]]+)\]/);
                      display = em ? `Failed to pull model: ${em[1]}` : 'Failed to pull model';
                    } else { display = clean.replace(/\[PULL_ERROR:[^\]]+\]/g, ''); }
                    const { thinking, response, isStillThinking } = parseThinking(display);
                    return (
                      <>
                        {thinking && <ThinkingBlock thinking={thinking} isStillThinking={isStillThinking} />}
                        {response && (
                          <div className="prose-aviation text-sm leading-relaxed dark:text-slate-200">
                            <ReactMarkdown>{response}</ReactMarkdown>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* Sources section */}
                  {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-white/5">
                      <button onClick={() => toggleSources(msg.id)}
                        className="flex items-center justify-between w-full text-left text-[10px] font-black uppercase tracking-widest outline-none mb-2 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
                        <span className="flex items-center gap-1.5">
                          <DocumentTextIcon className="w-4 h-4 text-sky-500" />
                          Reference Sources ({msg.sources.length})
                        </span>
                        <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${expandedSources[msg.id] ? 'rotate-180 text-sky-500' : ''}`} />
                      </button>

                      {expandedSources[msg.id] && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 animate-fade-in-up">
                          {msg.sources.map((src, idx) => (
                            <div key={idx}
                              className="p-3 rounded-xl border transition-all duration-200 bg-slate-50/50 dark:bg-slate-900/30 border-slate-200/40 dark:border-white/5 hover:border-sky-500/20 hover:bg-sky-500/5"
                              style={{ animationDelay: `${idx * 50}ms` }}>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-[130px]">{src.source}</span>
                                {src.page && (
                                  <span className="px-1.5 py-0.5 text-[9px] font-black rounded bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                    P. {src.page}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-600 dark:text-slate-400 line-clamp-2 italic mb-1.5">"{src.text}"</p>
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-450">
                                {(src.score * 100).toFixed(0)}% Match
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bubble action overlay (Copy) */}
                {msg.role === 'assistant' && (
                  <div className="absolute right-3 top-3 opacity-0 group-hover/msg:opacity-100 transition-opacity duration-200">
                    <button
                      onClick={() => handleCopyToClipboard(msg.content, msg.id)}
                      className="p-1.5 rounded-lg border bg-white dark:bg-[#112240] border-slate-200 dark:border-white/10 text-slate-400 hover:text-sky-500 dark:hover:text-sky-400 shadow-sm transition-all"
                      title="Copy to clipboard">
                      {copiedMessageId === msg.id ? (
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Streaming Bubble */}
          {streamingMessage && (() => {
            const { thinking, response, isStillThinking } = parseThinking(streamingMessage);
            return (
              <div className="flex items-start gap-4 justify-start animate-fade-in">
                <div className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm border bg-sky-500/8 dark:bg-sky-500/12 border-sky-500/15">
                  <SparklesIcon className="w-5 h-5 text-sky-500 animate-spin" style={{ animationDuration: '3s' }} />
                </div>
                <div className="chat-bubble-assistant max-w-[75%] relative">
                  {thinking && <ThinkingBlock thinking={thinking} isStillThinking={isStillThinking} />}
                  {response && (
                    <div className="prose-aviation text-sm leading-relaxed dark:text-slate-200">
                      <ReactMarkdown>{response}</ReactMarkdown>
                    </div>
                  )}
                  <div className="flex gap-1.5 items-center mt-3 pl-1">
                    <span className="stream-loading-dot" />
                    <span className="stream-loading-dot" />
                    <span className="stream-loading-dot" />
                  </div>
                </div>
              </div>
            );
          })()}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Floating Action Input Panel ── */}
        <div className="p-4 shrink-0 bg-gradient-to-t from-slate-50 dark:from-[#070e1a] to-slate-50/0 dark:to-[#070e1a]/0">
          <form onSubmit={handleSubmit}
            className="max-w-4xl mx-auto rounded-2xl border bg-white dark:bg-[#0f1c30]/90 border-slate-200 dark:border-white/10 shadow-lg dark:shadow-black/30 backdrop-blur-xl focus-within:border-sky-500/50 dark:focus-within:border-sky-500/40 focus-within:ring-4 focus-within:ring-sky-500/5 transition-all duration-200">

            {/* Input area text block */}
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a question about circulars or guidelines..."
              className="w-full bg-transparent px-5 py-4 focus:outline-none text-slate-800 dark:text-slate-100 text-sm font-medium resize-none min-h-[56px] max-h-[160px] scroll-premium placeholder:text-slate-400 dark:placeholder:text-slate-500"
              disabled={isLoading}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
            />

            {/* Panel status / quick controls */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-150 dark:border-white/5 rounded-b-2xl">
              <div className="flex items-end gap-2.5">

                {/* Model dropdown container A */}
                <div className="flex flex-col gap-1 relative model-dropdown-container">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 pl-1.5">Chat Model</span>
                  <button type="button" onClick={() => { setIsChatModelOpen(!isChatModelOpen); setIsTableModelOpen(false); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all duration-150 bg-sky-500/5 dark:bg-sky-500/10 border-sky-500/20 dark:border-sky-500/20 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10">
                    <SparklesIcon className="w-3.5 h-3.5" />
                    <span>{CHAT_MODELS.find(m => m.id === selectedChatModel)?.name || 'Chat Model'}</span>
                    <ChevronDownIcon className="w-3 h-3" />
                  </button>
                  {isChatModelOpen && <DropdownMenu items={CHAT_MODELS} selected={selectedChatModel} onSelect={handleChatModelChange} label="Select Chat Model" />}
                </div>

                {/* Model dropdown container B */}
                <div className="flex flex-col gap-1 relative model-dropdown-container">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 pl-1.5">OCR Provider</span>
                  <button type="button" onClick={() => { setIsTableModelOpen(!isTableModelOpen); setIsChatModelOpen(false); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all duration-150 bg-teal-500/5 dark:bg-teal-500/10 border-teal-500/20 dark:border-teal-500/20 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10">
                    <DocumentTextIcon className="w-3.5 h-3.5" />
                    <span>{TABLE_MODELS.find(m => m.id === selectedTableModel)?.name || 'Table OCR'}</span>
                    <ChevronDownIcon className="w-3 h-3" />
                  </button>
                  {isTableModelOpen && <DropdownMenu items={TABLE_MODELS} selected={selectedTableModel} onSelect={handleTableModelChange} label="Table Extraction Engine" />}
                </div>

                {/* Thinking Mode quick controls */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 pl-1.5">Thinking</span>
                  <div className="flex items-center rounded-full p-0.5 border bg-slate-100/80 dark:bg-slate-900/80 border-slate-200/60 dark:border-white/5">
                    {(['off', 'auto', 'on'] as const).map(mode => (
                      <button key={mode} type="button" onClick={() => setThinkingMode(mode)}
                        className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${thinkingMode === mode
                          ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                          : 'text-slate-400 dark:text-slate-550 hover:text-slate-650 dark:hover:text-slate-350'
                          }`}
                      >
                        {mode}
                      </button>
                    ))}
                    <div className="flex items-center gap-1 pl-2.5 pr-2.5 border-l border-slate-200 dark:border-white/5">
                      <CpuChipIcon className="w-3.5 h-3.5 transition-colors duration-200" style={{ color: thinkingMode === 'off' ? '#94A3B8' : '#0EA5E9' }} />
                    </div>
                  </div>
                </div>

              </div>

              {/* Submit button */}
              <button type="submit" disabled={isLoading || !input.trim()}
                className="p-2 rounded-xl text-white transition-all duration-200 flex items-center justify-center disabled:opacity-40 shadow-md shadow-sky-500/10 active:scale-95 bg-gradient-to-r from-sky-500 to-cyan-500">
                <PaperAirplaneIcon className="w-4 h-4" />
              </button>
            </div>
          </form>



          <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center mt-3 font-semibold tracking-wide">
            Sovereign Deploy · AI @ Airports Authority of India · Standard Compliance
          </p>
        </div>
      </div>

      {/* ── Model Download Overlay ── */}
      {downloadingModel !== null && (
        <div className="fixed inset-0 flex items-center justify-center z-50 animate-fade-in bg-slate-900/60 dark:bg-slate-950/70 backdrop-blur-md">
          <div className="rounded-3xl p-8 max-w-sm w-full mx-4 text-center animate-scale-in border bg-white dark:bg-[#0f1c30] border-slate-200 dark:border-white/10 shadow-2xl">
            <div className="h-16 w-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border bg-sky-500/5 dark:bg-sky-500/10 border-sky-500/15">
              <ArrowDownTrayIcon className="w-8 h-8 animate-bounce text-sky-500" />
            </div>
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 tracking-tight uppercase mb-2">Downloading Model</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">
              Pulling <span className="font-extrabold text-sky-500">{downloadingModel}</span> from registry...
            </p>
            <div className="w-full h-2.5 rounded-full mt-6 overflow-hidden bg-slate-100 dark:bg-slate-900">
              <div className="h-full transition-all duration-300 bg-gradient-to-r from-sky-500 to-cyan-500"
                style={{ width: `${downloadProgress ?? 0}%` }} />
            </div>
            <div className="flex items-center justify-between text-[10px] font-black text-slate-400 dark:text-slate-500 mt-2 uppercase tracking-wide">
              <span>{downloadProgress !== null ? 'Downloading' : 'Connecting'}</span>
              <span>{downloadProgress !== null ? `${downloadProgress}%` : '...'}</span>
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-6 leading-relaxed border-t border-slate-100 dark:border-white/5 pt-4">
              Models are cached locally. Subsequent queries will launch instantly.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
