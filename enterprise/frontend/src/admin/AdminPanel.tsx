import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeftIcon,
  CpuChipIcon,
  DevicePhoneMobileIcon,
  DeviceTabletIcon,
  ComputerDesktopIcon,
  CloudArrowUpIcon,
  ArrowPathIcon,
  TrashIcon,
  PlusIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { landingApi } from '../api/client';
import PinVerificationModal from './PinVerificationModal';
import LandingHeroSection from '../components/LandingHeroSection';
import LandingBottomSection from '../components/LandingBottomSection';
import logo from '../assets/logo.svg';

interface Pillar {
  title: string;
  description: string;
  color: string;
}

interface Subsection {
  title: string;
  content: string;
}

interface CustomSection {
  id: string;
  title: string;
  subsections: Subsection[];
}

interface LandingContent {
  tagline: string;
  vision_title: string;
  vision_description: string;
  pillars: Pillar[];
  custom_sections?: CustomSection[];
  chat_card_title: string;
  chat_card_description: string;
  documents_card_title: string;
  documents_card_description: string;
}

const defaultContent: LandingContent = {
  tagline: 'Navigating the Future of Safe & Smart Skies',
  vision_title: 'Our Sovereign Intelligence Mission',
  vision_description: 'AI @ AAI serves as our sovereign digital wing...',
  pillars: [],
  custom_sections: [],
  chat_card_title: 'Launch Chat Assistant',
  chat_card_description: 'Engage with our reasoning AI models...',
  documents_card_title: 'Manage Document Library',
  documents_card_description: 'Upload, process, and ingest compliance PDFs...'
};

const AdminPanel: React.FC = () => {
  const navigate = useNavigate();
  const { theme, user } = useAuth();
  
  const [content, setContent] = useState<LandingContent>(defaultContent);
  const [editedContent, setEditedContent] = useState<LandingContent>(defaultContent);
  const [isFetching, setIsFetching] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  
  // Viewport simulator settings
  const [viewportSize, setViewportSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  
  // Ref for custom scroll handles
  const dummyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check auth status
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    
    // Check if user is actually admin
    if (user && !user.is_admin) {
      toast.error("Access Denied: Standard accounts cannot enter the Editor Workspace.");
      navigate('/');
      return;
    }
    
    fetchLandingContent();
  }, [user]);

  const fetchLandingContent = async () => {
    setIsFetching(true);
    try {
      const r = await landingApi.get();
      if (r.data) {
        setContent(r.data);
        setEditedContent(JSON.parse(JSON.stringify(r.data)));
      }
    } catch {
      toast.error('Failed to load landing content');
    } finally {
      setIsFetching(false);
    }
  };

  const handleFieldChange = (key: keyof LandingContent, value: string) => {
    setEditedContent(prev => ({ ...prev, [key]: value }));
  };

  const handlePillarChange = (idx: number, key: 'title' | 'description', value: string) => {
    setEditedContent(prev => {
      const nextPillars = [...prev.pillars];
      nextPillars[idx] = { ...nextPillars[idx], [key]: value };
      return { ...prev, pillars: nextPillars };
    });
  };

  // Custom section actions
  const generateId = () => 'sec-' + Math.random().toString(36).substring(2, 9);
  
  const handleAddSection = () => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: [
        ...(prev.custom_sections || []),
        { id: generateId(), title: 'New Custom Section', subsections: [] }
      ]
    }));
  };

  const handleRemoveSection = (id: string) => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: (prev.custom_sections || []).filter(s => s.id !== id)
    }));
  };

  const handleAddSubsection = (sectionId: string) => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: (prev.custom_sections || []).map(s => 
        s.id === sectionId 
          ? { ...s, subsections: [...s.subsections, { title: 'New Subsection', content: 'Enter description here...' }] } 
          : s
      )
    }));
  };

  const handleRemoveSubsection = (sectionId: string, subIdx: number) => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: (prev.custom_sections || []).map(s => 
        s.id === sectionId 
          ? { ...s, subsections: s.subsections.filter((_, i) => i !== subIdx) } 
          : s
      )
    }));
  };

  const handleCustomSectionTitleChange = (sectionId: string, title: string) => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: (prev.custom_sections || []).map(s => 
        s.id === sectionId ? { ...s, title } : s
      )
    }));
  };

  const handleSubsectionChange = (sectionId: string, subIdx: number, key: 'title' | 'content', value: string) => {
    setEditedContent(prev => ({
      ...prev,
      custom_sections: (prev.custom_sections || []).map(s => {
        if (s.id !== sectionId) return s;
        const nextSubs = [...s.subsections];
        nextSubs[subIdx] = { ...nextSubs[subIdx], [key]: value };
        return { ...s, subsections: nextSubs };
      })
    }));
  };

  const handleDiscardChanges = () => {
    setEditedContent(JSON.parse(JSON.stringify(content)));
    toast.success('Draft reset to published configuration');
  };

  const handlePublishConfirm = async (credentials: { password?: string; pin?: string }) => {
    setIsPublishing(true);
    try {
      // Pass content alongside verification credentials
      const payload = {
        content: editedContent,
        ...credentials
      };
      await landingApi.save(payload);
      setContent(JSON.parse(JSON.stringify(editedContent)));
      setIsVerifyOpen(false);
      toast.success('Landing page published live successfully!');
    } catch (err: any) {
      throw err; // throw to be caught and displayed by the verification modal
    } finally {
      setIsPublishing(false);
    }
  };

  // CSS width helpers for simulated viewport sizing
  const getViewportWidthClass = () => {
    switch (viewportSize) {
      case 'mobile': return 'w-[375px] h-[640px] rounded-[36px] border-[12px] border-slate-900 dark:border-slate-800 shadow-xl overflow-y-auto';
      case 'tablet': return 'w-[768px] h-[820px] rounded-[24px] border-[8px] border-slate-900 dark:border-slate-800 shadow-xl overflow-y-auto';
      case 'desktop': 
      default: return 'w-full h-full border-0 overflow-y-auto';
    }
  };

  if (isFetching) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#070e1a]">
        <ArrowPathIcon className="w-10 h-10 text-sky-500 animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">
          Loading Visual Workspace...
        </span>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#eaf0f6] dark:bg-[#070e1a] text-slate-700 dark:text-slate-200">
      
      {/* ── Visual Workspace Top Toolbar ── */}
      <header className="h-16 px-6 border-b flex items-center justify-between z-30 shrink-0 bg-white/95 dark:bg-[#091220]/95 border-slate-200/80 dark:border-white/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/')} 
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-sky-500 hover:border-sky-200 hover:scale-105 transition-all"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            <span>Portal</span>
          </button>
          <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-sky-500/10 border border-sky-500/20">
            <CpuChipIcon className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight">Visual Portal Builder</h1>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Canva Edition · Live Sync</p>
          </div>
        </div>

        {/* Viewport size selectors */}
        <div className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200/50 dark:border-white/5">
          <button
            onClick={() => setViewportSize('desktop')}
            className={`p-2 rounded-lg transition-all ${viewportSize === 'desktop' ? 'bg-sky-500/10 text-sky-400' : 'text-slate-400 hover:text-slate-200'}`}
            title="Desktop Layout"
          >
            <ComputerDesktopIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportSize('tablet')}
            className={`p-2 rounded-lg transition-all ${viewportSize === 'tablet' ? 'bg-sky-500/10 text-sky-400' : 'text-slate-400 hover:text-slate-200'}`}
            title="Tablet Layout"
          >
            <DeviceTabletIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewportSize('mobile')}
            className={`p-2 rounded-lg transition-all ${viewportSize === 'mobile' ? 'bg-sky-500/10 text-sky-400' : 'text-slate-400 hover:text-slate-200'}`}
            title="Mobile Layout"
          >
            <DevicePhoneMobileIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleDiscardChanges}
            className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:text-rose-500 hover:border-rose-500/30 transition-all hover:scale-105"
          >
            Discard
          </button>
          <button
            onClick={() => setIsVerifyOpen(true)}
            className="flex items-center gap-1.5 px-4.5 py-2 rounded-xl text-xs font-bold text-white transition-all hover:scale-105 active:scale-95 shadow-md"
            style={{ background: 'linear-gradient(135deg, #0ea5e9, #06b6d4)', boxShadow: '0 4px 12px rgba(14,165,233,0.3)' }}
          >
            <CloudArrowUpIcon className="w-4 h-4" />
            <span>Publish Live</span>
          </button>
        </div>
      </header>

      {/* ── Main Panel Grid ── */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT WORKSPACE PANEL: Form editor inputs */}
        <div className="w-[380px] lg:w-[450px] shrink-0 border-r border-slate-200/80 dark:border-white/5 bg-white dark:bg-[#09111e] flex flex-col z-20">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/5 bg-slate-50 dark:bg-slate-900/30 flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Layout Properties</span>
            <span className="px-2 py-0.5 text-[9px] font-extrabold bg-sky-500/10 text-sky-400 border border-sky-500/25 rounded-md uppercase tracking-wider">Editor Panel</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6 scroll-premium">
            
            {/* HERO SECTION EDIT */}
            <div className="rounded-2xl border p-4.5 bg-slate-50/50 dark:bg-slate-900/10 border-slate-200/60 dark:border-white/5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Component 1</span>
              <h3 className="text-xs font-black tracking-wide text-sky-400 uppercase mt-0.5 mb-4">Hero Section</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={editedContent.tagline}
                    onChange={e => handleFieldChange('tagline', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:border-sky-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Vision Title
                  </label>
                  <input
                    type="text"
                    value={editedContent.vision_title}
                    onChange={e => handleFieldChange('vision_title', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:border-sky-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                    Vision Description
                  </label>
                  <textarea
                    value={editedContent.vision_description}
                    onChange={e => handleFieldChange('vision_description', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white focus:border-sky-500/50 min-h-[100px] resize-y leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* PILLARS SECTION EDIT */}
            <div className="rounded-2xl border p-4.5 bg-slate-50/50 dark:bg-slate-900/10 border-slate-200/60 dark:border-white/5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Component 2</span>
              <h3 className="text-xs font-black tracking-wide text-sky-400 uppercase mt-0.5 mb-4">Pillars of Excellence</h3>
              
              <div className="space-y-4">
                {editedContent.pillars.map((pillar, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/5 bg-slate-100/30 dark:bg-slate-950/20">
                    <span className="text-[9px] font-black text-slate-400 tracking-wider block mb-2 uppercase">
                      Pillar #{idx + 1}
                    </span>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Pillar Title
                        </label>
                        <input
                          type="text"
                          value={pillar.title}
                          onChange={e => handlePillarChange(idx, 'title', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg text-xs font-semibold focus:outline-none transition-all duration-200 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white focus:border-sky-500/50"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Description
                        </label>
                        <textarea
                          value={pillar.description}
                          onChange={e => handlePillarChange(idx, 'description', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg text-xs focus:outline-none transition-all duration-200 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white focus:border-sky-500/50 min-h-[60px] resize-none leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ACTION GATEWAY CARDS EDIT */}
            <div className="rounded-2xl border p-4.5 bg-slate-50/50 dark:bg-slate-900/10 border-slate-200/60 dark:border-white/5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Component 3</span>
              <h3 className="text-xs font-black tracking-wide text-sky-400 uppercase mt-0.5 mb-4">Gateway Cards</h3>
              
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/5 bg-slate-100/30 dark:bg-slate-950/20">
                  <span className="text-[9px] font-black text-slate-400 tracking-wider block mb-2 uppercase">Chat Assistant Card</span>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editedContent.chat_card_title}
                      onChange={e => handleFieldChange('chat_card_title', e.target.value)}
                      placeholder="Title"
                      className="w-full px-3 py-2 rounded-lg text-xs font-semibold focus:outline-none bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white"
                    />
                    <textarea
                      value={editedContent.chat_card_description}
                      onChange={e => handleFieldChange('chat_card_description', e.target.value)}
                      placeholder="Description"
                      className="w-full px-3 py-2 rounded-lg text-xs focus:outline-none bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white min-h-[60px] resize-none"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/5 bg-slate-100/30 dark:bg-slate-950/20">
                  <span className="text-[9px] font-black text-slate-400 tracking-wider block mb-2 uppercase">Library Card</span>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editedContent.documents_card_title}
                      onChange={e => handleFieldChange('documents_card_title', e.target.value)}
                      placeholder="Title"
                      className="w-full px-3 py-2 rounded-lg text-xs font-semibold focus:outline-none bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white"
                    />
                    <textarea
                      value={editedContent.documents_card_description}
                      onChange={e => handleFieldChange('documents_card_description', e.target.value)}
                      placeholder="Description"
                      className="w-full px-3 py-2 rounded-lg text-xs focus:outline-none bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white min-h-[60px] resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CUSTOM SECTIONS EDIT */}
            <div className="rounded-2xl border p-4.5 bg-slate-50/50 dark:bg-slate-900/10 border-slate-200/60 dark:border-white/5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Component 4</span>
              <h3 className="text-xs font-black tracking-wide text-sky-400 uppercase mt-0.5 mb-2">Custom Sections</h3>
              
              <div className="space-y-4">
                {(editedContent.custom_sections || []).map((section, sIdx) => (
                  <div key={section.id} className="p-4 rounded-xl border border-sky-500/15 bg-sky-500/5 relative">
                    <button 
                      onClick={() => handleRemoveSection(section.id)}
                      className="absolute top-2 right-2 p-1 text-rose-400 hover:text-rose-500 transition-colors"
                      title="Delete Section"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                    
                    <div className="mb-4 pr-6">
                      <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Section Title
                      </label>
                      <input
                        type="text"
                        value={section.title}
                        onChange={e => handleCustomSectionTitleChange(section.id, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-xs font-bold focus:outline-none bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-slate-850 dark:text-white focus:border-sky-500/50"
                      />
                    </div>

                    {/* Subsections list */}
                    <div className="space-y-3 mb-4">
                      {section.subsections.map((sub, subIdx) => (
                        <div key={subIdx} className="p-3 rounded-lg border border-slate-200/80 dark:border-white/5 bg-slate-100/50 dark:bg-slate-950/20 relative">
                          <button
                            onClick={() => handleRemoveSubsection(section.id, subIdx)}
                            className="absolute top-2 right-2 text-slate-400 hover:text-rose-400"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                          
                          <div className="space-y-2 pr-4">
                            <input
                              type="text"
                              value={sub.title}
                              onChange={e => handleSubsectionChange(section.id, subIdx, 'title', e.target.value)}
                              placeholder="Subtitle"
                              className="w-full bg-transparent border-b border-sky-500/20 text-xs font-bold focus:outline-none py-1 text-slate-850 dark:text-white"
                            />
                            <textarea
                              value={sub.content}
                              onChange={e => handleSubsectionChange(section.id, subIdx, 'content', e.target.value)}
                              placeholder="Content Description"
                              className="w-full bg-transparent text-[11px] focus:outline-none min-h-[50px] resize-none leading-relaxed text-slate-500 dark:text-slate-400"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handleAddSubsection(section.id)}
                      className="w-full py-1.5 border border-dashed border-sky-500/30 text-[10px] font-bold text-sky-400 hover:bg-sky-500/10 rounded-lg flex items-center justify-center gap-1 transition-all"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      <span>Add Subsection</span>
                    </button>
                  </div>
                ))}

                <button
                  onClick={handleAddSection}
                  className="w-full py-2.5 border-2 border-dashed border-sky-500/20 text-xs font-bold text-sky-400 hover:bg-sky-500/5 rounded-xl flex items-center justify-center gap-1.5 transition-all"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add New Custom Section</span>
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT PREVIEW PANEL: Responsive Simulated Device frame */}
        <div className="flex-1 overflow-hidden bg-slate-150 dark:bg-[#070d18] flex flex-col items-center justify-center p-4 lg:p-8 relative">
          
          {/* Subtle background guides */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05] grid grid-cols-12 h-full w-full border-t border-slate-500">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="border-r border-slate-400 h-full" />
            ))}
          </div>

          <div className="z-10 w-full flex items-center justify-between shrink-0 mb-4 max-w-5xl">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Live Mockup Preview ({viewportSize.toUpperCase()})
            </span>
            <a 
              href="/" 
              target="_blank" 
              rel="noreferrer" 
              className="flex items-center gap-1 text-[10px] font-extrabold text-sky-400 hover:text-sky-500 transition-colors uppercase tracking-wider"
            >
              <span>Open Public Page</span>
              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Interactive frame viewport wrapper */}
          <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
            <div 
              className={`border border-slate-200 dark:border-white/5 transition-all duration-300 relative overflow-hidden ${getViewportWidthClass()}`}
              style={{
                background: theme === 'dark' ? 'linear-gradient(135deg, #070e1a 0%, #0a1628 60%, #0d2137 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 60%, #cbd5e1 100%)',
                boxShadow: theme === 'dark' ? '0 25px 50px -12px rgba(0,0,0,0.8)' : '0 25px 50px -12px rgba(0,0,0,0.1)'
              }}
            >
              
              {/* ── Decorative background (HUD, Auroras, Runway Beacons) ── */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
                {/* Soft Shifting Aurora Orbs */}
                {theme === 'dark' ? (
                  <>
                    <div className="absolute top-[-10%] right-[10%] w-[600px] h-[600px] rounded-full opacity-[0.12] animate-aurora-1 mix-blend-screen"
                      style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.3) 0%, rgba(56,189,248,0.1) 40%, transparent 70%)', filter: 'blur(80px)' }} />
                    <div className="absolute bottom-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.12] animate-aurora-2 mix-blend-screen"
                      style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.3) 0%, rgba(13,148,136,0.1) 40%, transparent 70%)', filter: 'blur(80px)' }} />
                  </>
                ) : (
                  <>
                    <div className="absolute top-[-10%] right-[10%] w-[600px] h-[600px] rounded-full opacity-[0.15] animate-aurora-1"
                      style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, transparent 70%)', filter: 'blur(80px)' }} />
                    <div className="absolute bottom-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.12] animate-aurora-2"
                      style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.15) 0%, transparent 70%)', filter: 'blur(80px)' }} />
                  </>
                )}

                {/* 3D Perspective Virtual Runway Grid */}
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1200px] h-[400px] pointer-events-none"
                  style={{
                    opacity: theme === 'dark' ? 0.85 : 0.65,
                    transition: 'opacity 0.2s ease-out',
                    perspective: '500px',
                  }}
                >
                  <div className="w-full h-full origin-bottom" style={{ transform: 'rotateX(80deg)' }}>
                    <div className="absolute inset-0 runway-grid-texture" />
                    <div className="absolute top-0 bottom-0 left-1/2 w-4 -translate-x-1/2 runway-centerline-texture" />
                    <div className="absolute top-0 bottom-0 left-[18%] w-[1px] flex flex-col justify-between items-center py-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full bg-sky-400/80 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} />
                      ))}
                    </div>
                    <div className="absolute top-0 bottom-0 right-[18%] w-[1px] flex flex-col justify-between items-center py-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full bg-sky-400/80 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Left Side: Airspeed Tape HUD */}
                <div className="absolute left-2 md:left-4 top-1/4 bottom-1/4 w-10 border-r border-sky-500/20 dark:border-sky-500/15 flex flex-col pr-1 pointer-events-none select-none opacity-60 dark:opacity-40">
                  <div className="h-full w-full relative overflow-hidden">
                    <div className="absolute inset-0 flex flex-col justify-between py-4 animate-hud-scroll">
                      {[240, 200, 160, 120].map(val => (
                        <div key={val} className="flex items-center gap-1 justify-end">
                          <span className="text-[8px] font-mono text-sky-700/65 dark:text-sky-400/50 font-bold">{val}</span>
                          <div className="w-1.5 h-[1px] bg-sky-600/40 dark:bg-sky-500/30" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="absolute left-full top-1/2 -translate-y-1/2 flex items-center pl-0.5">
                    <div className="w-0 h-0 border-y-[4px] border-y-transparent border-l-[5px] border-l-teal-500 dark:border-l-teal-400" />
                    <span className="text-[8px] font-mono font-black text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-950/80 px-1 py-0.5 border border-teal-200 dark:border-teal-500/45 rounded shadow-sm">
                      145 KT
                    </span>
                  </div>
                </div>

                {/* Right Side: Altitude Tape HUD */}
                <div className="absolute right-2 md:right-4 top-1/4 bottom-1/4 w-10 border-l border-sky-500/20 dark:border-sky-500/15 flex flex-col pl-1 pointer-events-none select-none opacity-60 dark:opacity-40">
                  <div className="h-full w-full relative overflow-hidden">
                    <div className="absolute inset-0 flex flex-col justify-between py-4 animate-hud-scroll-reverse">
                      {[4000, 3000, 2000, 1000].map(val => (
                        <div key={val} className="flex items-center gap-1 justify-start">
                          <div className="w-1.5 h-[1px] bg-sky-600/40 dark:bg-sky-500/30" />
                          <span className="text-[8px] font-mono text-sky-700/65 dark:text-sky-400/50 font-bold">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="absolute right-full top-1/2 -translate-y-1/2 flex items-center pr-0.5">
                    <span className="text-[8px] font-mono font-black text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-950/80 px-1 py-0.5 border border-teal-200 dark:border-teal-500/45 rounded shadow-sm">
                      3000 FT
                    </span>
                    <div className="w-0 h-0 border-y-[4px] border-y-transparent border-r-[5px] border-r-teal-500 dark:border-r-teal-400" />
                  </div>
                </div>
              </div>

              {/* ── TOP RUNWAY DASH ── */}
              <div className="absolute top-0 left-0 right-0 h-0.5 z-10 runway-dashes opacity-40 pointer-events-none" />

              {/* Simulated Page Content (Render actual components in real-time) */}
              <div className="w-full h-full flex flex-col relative z-20 overflow-y-auto scroll-premium editor-preview-mode">
                
                {/* Header Mockup */}
                <div className="px-6 py-4 border-b border-slate-200 dark:border-white/5 flex items-center justify-between shrink-0 bg-white/80 dark:bg-[#070e1a]/80 backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 flex items-center justify-center bg-sky-500/10 rounded p-1">
                      <img src={logo} className="h-full w-auto object-contain" alt="" />
                    </div>
                    <span className="text-[10px] font-bold tracking-widest text-slate-800 dark:text-slate-100">AI @ AAI</span>
                  </div>
                  <span className="px-2.5 py-1 text-[9px] font-black rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/25">Go to Console</span>
                </div>

                {/* Hero Section component */}
                <div className="max-w-5xl mx-auto px-6 pt-14 pb-8 lg:pt-20 lg:pb-12 relative z-10 w-full">
                  <LandingHeroSection
                    theme={theme}
                    isEditing={false} // pass false to avoid input rendering inside preview
                    content={editedContent} // sync preview to modified content
                    editedContent={editedContent}
                    handleFieldChange={() => {}}
                    handlePillarChange={() => {}}
                    pillarsList={editedContent.pillars}
                    visionRef={dummyRef}
                    pillarsRef={dummyRef}
                  />
                </div>

                {/* Simulated Models Grid */}
                <div className="py-12 border-y border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-slate-950/20 flex flex-col items-center w-full">
                  <span className="text-[9px] font-black text-sky-400 uppercase tracking-widest mb-2">Aviation Models</span>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mb-6 uppercase tracking-wider">Sovereign Models Available</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-6 w-full max-w-4xl">
                    {['rnj-1 (Aviation Standard)', 'gemma-4:31b (Reasoning Pro)', 'sarvam-2b (Indic Multilingual)'].map((name, i) => (
                      <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-slate-950/40 text-center">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">{name}</span>
                        <p className="text-[10px] text-slate-400 mt-2 font-medium leading-relaxed">
                          Optimized for low-latency operational directives search.
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom section component */}
                <div className="max-w-5xl mx-auto px-6 pt-14 pb-8 lg:pt-20 lg:pb-12 relative z-10 w-full">
                  <LandingBottomSection
                    theme={theme}
                    isEditing={false}
                    content={editedContent}
                    editedContent={editedContent}
                    customSectionsList={editedContent.custom_sections || []}
                    customRef={dummyRef}
                    actionCardsRef={dummyRef}
                    handleAddSection={() => {}}
                    handleRemoveSection={() => {}}
                    handleAddSubsection={() => {}}
                    handleRemoveSubsection={() => {}}
                    handleCustomSectionTitleChange={() => {}}
                    handleSubsectionChange={() => {}}
                    handleFieldChange={() => {}}
                  />
                </div>

                {/* ── LANDING RUNWAY (Scroll flow relative runway) ── */}
                <div className="relative w-full h-[300px] overflow-hidden flex justify-center mt-12 mb-6 pointer-events-none select-none">
                  <div className="w-[1200px] h-full origin-bottom relative border-t border-x border-sky-400/40"
                       style={{
                         transform: 'rotateX(75deg)',
                         background: theme === 'dark' 
                           ? 'linear-gradient(to top, rgba(8, 17, 32, 0.95) 0%, rgba(13, 27, 42, 0.7) 100%)'
                           : 'linear-gradient(to top, rgba(219, 228, 238, 0.95) 0%, rgba(191, 219, 254, 0.8) 100%)',
                         boxShadow: theme === 'dark'
                           ? '0 0 80px rgba(14, 165, 233, 0.35), inset 0 0 100px rgba(0, 0, 0, 0.95)'
                           : '0 0 80px rgba(14, 165, 233, 0.15), inset 0 0 100px rgba(255, 255, 255, 0.7)',
                       }}>
                    <div className="absolute inset-0 runway-grid-texture opacity-80" />
                    <div className="absolute top-0 bottom-0 left-1/2 w-4 -translate-x-1/2 runway-centerline-texture" />
                    <div className="absolute top-0 bottom-0 left-[23%] w-1.5 bg-slate-900/65 dark:bg-white/65" />
                    <div className="absolute top-0 bottom-0 right-[23%] w-1.5 bg-slate-900/65 dark:bg-white/65" />
                    <div className="absolute bottom-6 left-[25%] right-[25%] h-16 flex justify-between pointer-events-none opacity-80">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="w-2.5 h-full bg-slate-900 dark:bg-white" />
                      ))}
                    </div>
                    <div className="absolute bottom-28 left-1/2 -translate-x-1/2 text-4xl font-mono font-black text-slate-800/40 dark:text-white/45 select-none tracking-wider">
                      27L
                    </div>
                    <div className="absolute top-0 bottom-0 left-[22%] w-[1px] flex flex-col justify-between items-center py-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className={`w-2.5 h-2.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} />
                      ))}
                    </div>
                    <div className="absolute top-0 bottom-0 right-[22%] w-[1px] flex flex-col justify-between items-center py-4">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className={`w-2.5 h-2.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Mockup */}
                <div className="py-6 border-t border-slate-200 dark:border-white/5 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50/30 dark:bg-slate-950/20">
                  © {new Date().getFullYear()} Airports Authority of India. All rights reserved.
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>

      {/* ── Security PIN Verification Modal ── */}
      <PinVerificationModal
        isOpen={isVerifyOpen}
        onClose={() => setIsVerifyOpen(false)}
        onConfirm={handlePublishConfirm}
        isPublishing={isPublishing}
      />

    </div>
  );
};

export default AdminPanel;
