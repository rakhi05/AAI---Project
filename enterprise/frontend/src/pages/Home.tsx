import React from 'react';
import { Link } from 'react-router-dom';
import { useScrollReveal, useStaggerReveal } from '../hooks/useScrollReveal';
import {
  ChatBubbleLeftRightIcon,
  DocumentIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  PresentationChartLineIcon,
  AcademicCapIcon,
  RocketLaunchIcon,
  CheckIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import logo from '../assets/logo.svg';
import { landingApi } from '../api/client';
import { toast } from 'react-hot-toast';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WelcomeLanding from '../components/WelcomeLanding';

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
  vision_description:
    'AI @ AAI serves as our sovereign digital wing, designed to enhance operational efficiency, airspace safety, and decision-making capabilities across all Airports Authority of India facilities. By uniting advanced open-weight reasoning models with structured policy files, manuals, and operations criteria, we empower our personnel to build a smarter, safer, and more connected aviation ecosystem.',
  pillars: [
    {
      title: 'Airspace & Safety Excellence',
      description:
        'AI-driven reasoning support to ensure absolute safety compliance, hazard identification, and air traffic guidelines alignment.',
      color: 'from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    },
    {
      title: 'Operational Intelligence',
      description:
        'Optimizing runway utilization, terminal log analysis, and resource coordination models for airport performance.',
      color: 'from-cyan-500/10 to-teal-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    },
    {
      title: 'Circulars & Regulatory Hub',
      description:
        'Instantly parse, index, and query historical policy updates, circulars, and standard operating procedures (SOPs).',
      color: 'from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    },
    {
      title: 'Next-Gen Aviation Systems',
      description:
        'Empowering our aviation engineers, ground control staff, and officers with sovereign generative AI capabilities.',
      color: 'from-sky-500/10 to-cyan-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
    },
  ],
  custom_sections: [
    {
      id: 'sec-default-infra',
      title: 'Sovereign Digital Initiatives',
      subsections: [
        {
          title: 'Airspace Infrastructure',
          content:
            'Deploying secure, local compute networks to run edge models for predictive traffic analysis and safety warning assistance.',
        },
        {
          title: 'Regulatory Compliance Engine',
          content:
            'Leveraging custom RAG pipelines to verify newly issued flight directives against historical records for perfect alignment.',
        },
      ],
    },
  ],
  chat_card_title: 'Launch Chat Assistant',
  chat_card_description:
    'Engage with our reasoning AI models to search circulars, synthesize regulations, and analyze document collections.',
  documents_card_title: 'Manage Document Library',
  documents_card_description:
    'Upload, process, and ingest circulars, manuals, and compliance PDFs into the sovereign vector database.',
};

const pillarIcons = [ShieldCheckIcon, PresentationChartLineIcon, AcademicCapIcon, RocketLaunchIcon];
const pillarAccents = ['#10B981', '#06B6D4', '#F59E0B', '#0EA5E9'];

const models = [
  {
    id: 'model-rnj',
    name: 'RNJ Model',
    badge: 'Sovereign Reasoner',
    tagline: 'Inspired by Srinivasa Ramanujan',
    description:
      'Sovereign reasoning engine specialized in advanced mathematical formulations, symbolic logic, and complex analytical proofs. Adapted for highly rigorous operations research.',
    accent: '#F59E0B',
    icon: (
      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 1 0 0-8c-2 0-4 1.33-6 4Z" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'model-sarvam',
    name: 'Sarvam Indic',
    badge: 'Indic Native',
    tagline: 'Sovereign Regional Translation',
    description:
      'High-throughput language specialist optimized for 22+ regional Indian languages. Offers light-speed localized translations, cultural synthesis, and low-latency voice pipeline adaptation.',
    accent: '#14B8A6',
    icon: (
      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m5 8 6 6 6-6M4 14h16" />
        <path d="M2 5h20M12 2v20" strokeWidth="1" strokeDasharray="3 3" />
      </svg>
    ),
  },
  {
    id: 'model-llama3',
    name: 'Llama 3',
    badge: 'General Workhorse',
    tagline: 'High-Capacity Instruction Engine',
    description:
      'Versatile instruction-following foundation model. Adapted for general-purpose code generation, natural language synthesis, circular cross-referencing, and general chat support.',
    accent: '#0EA5E9',
    icon: (
      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M9 9h6M9 13h6M9 17h3" />
      </svg>
    ),
  },
  {
    id: 'model-gemma2',
    name: 'Gemma 2',
    badge: 'Airspace Safety',
    tagline: 'DeepMind Operational Intelligence',
    description:
      "DeepMind's agile instruction-following operational tuner. Delivers stellar safety compliance reasoning, airspace guidelines validation, and precise procedural parsing.",
    accent: '#10B981',
    icon: (
      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2L4 10l8 12 8-12z" />
        <path d="M12 2v20M4 10h16" strokeWidth="1" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    id: 'model-mistral',
    name: 'Mistral',
    badge: 'Semantic Parser',
    tagline: 'Efficient Structure Extractor',
    description:
      'Hyper-efficient semantic parsing model. Ideal for document structure tagging, table mapping fallbacks, high-volume OCR chunk extraction, and fast indexing.',
    accent: '#F97316',
    icon: (
      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z" />
        <path d="M19 14h-3a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2zM8 6H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z" />
      </svg>
    ),
  },
];

const getLightModeAccent = (accent: string) => {
  if (accent === '#F59E0B') return '#D97706'; // amber-600
  if (accent === '#14B8A6') return '#0D9488'; // teal-600
  if (accent === '#0EA5E9') return '#0284C7'; // sky-600
  if (accent === '#10B981') return '#059669'; // emerald-600
  if (accent === '#F97316') return '#EA580C'; // orange-600
  return accent;
};

const getSubsectionIcon = (title: string, index: number) => {
  const lower = title.toLowerCase();
  if (lower.includes('infra') || lower.includes('space') || lower.includes('network') || lower.includes('runway')) {
    return <RocketLaunchIcon className="w-5 h-5" />;
  }
  if (lower.includes('complian') || lower.includes('regulat') || lower.includes('check') || lower.includes('policy')) {
    return <ShieldCheckIcon className="w-5 h-5" />;
  }
  if (lower.includes('document') || lower.includes('file') || lower.includes('data')) {
    return <DocumentIcon className="w-5 h-5" />;
  }
  if (index % 3 === 0) return <PresentationChartLineIcon className="w-5 h-5" />;
  if (index % 3 === 1) return <AcademicCapIcon className="w-5 h-5" />;
  return <ChatBubbleLeftRightIcon className="w-5 h-5" />;
};

const Home: React.FC = () => {
  const theme = 'dark';
  const [showWelcome, setShowWelcome] = React.useState(true);

  const planeRef = React.useRef<HTMLDivElement>(null);
  const runwayRef = React.useRef<HTMLDivElement>(null);
  const lastScrollProgressRef = React.useRef(0);
  const rafIdRef = React.useRef<number | null>(null);

  const updatePlaneAndRunwayStyles = React.useCallback((progress: number) => {
    // 1. Plane style calculation
    let x = 50;
    let y = 80;
    let scale = 1.15;
    let rotate = 0;
    const opacity = 0.95;

    if (progress <= 0.25) {
      const t = progress / 0.25;
      y = 80 - t * 64;
      x = 50 - t * 32;
      scale = 1.15 - t * 0.55;
      rotate = t * 90;
    } else if (progress <= 0.75) {
      const t = (progress - 0.25) / 0.5;
      y = 16 + Math.sin(t * Math.PI * 2) * 3;
      x = 18 + t * 64;
      scale = 0.6;
      rotate = 90 + Math.sin(t * Math.PI * 4) * 2;
    } else {
      const t = (progress - 0.75) / 0.25;
      y = 16 + t * 64;
      x = 82 - t * 32;
      scale = 0.6 + t * 0.55;
      rotate = 90 * (1 - t);
    }

    if (planeRef.current) {
      planeRef.current.style.left = `${x}%`;
      planeRef.current.style.top = `${y}%`;
      planeRef.current.style.transform = `translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`;
      planeRef.current.style.opacity = `${opacity}`;
    }

    // 2. Departure runway style calculation
    let runwayOpacity = theme === 'dark' ? 0.15 : 0.08;
    if (progress <= 0.6) {
      const t = progress / 0.6;
      const startOpacity = theme === 'dark' ? 0.85 : 0.65;
      const endOpacity = theme === 'dark' ? 0.15 : 0.08;
      runwayOpacity = startOpacity - t * (startOpacity - endOpacity);
    }

    if (runwayRef.current) {
      runwayRef.current.style.opacity = `${runwayOpacity}`;
    }
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const maxScroll = target.scrollHeight - target.clientHeight;
    if (maxScroll <= 0) return;
    
    const progress = target.scrollTop / maxScroll;
    lastScrollProgressRef.current = progress;

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(() => {
        updatePlaneAndRunwayStyles(lastScrollProgressRef.current);
        rafIdRef.current = null;
      });
    }
  };

  React.useEffect(() => {
    updatePlaneAndRunwayStyles(0);
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [updatePlaneAndRunwayStyles]);

  const [content, setContent] = React.useState<LandingContent>(defaultContent);
  const [editedContent, setEditedContent] = React.useState<LandingContent>(defaultContent);
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [drumIndex, setDrumIndex] = React.useState(0);

  // Track window height for dynamic drum scaling on smaller viewports
  const [windowHeight, setWindowHeight] = React.useState(window.innerHeight);
  React.useEffect(() => {
    const handleResize = () => setWindowHeight(window.innerHeight);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isCompactScreen = windowHeight < 800;
  const SLOT_HEIGHT = isCompactScreen ? 320 : 420;      // each card slot — generous enough for full content
  const CONTAINER_HEIGHT = isCompactScreen ? 500 : 650; // visible window — active + peek of adjacent

  const scrollDrumUp = () => setDrumIndex(p => Math.max(0, p - 1));
  const scrollDrumDown = () => setDrumIndex(p => Math.min(models.length - 1, p + 1));

  const [isDrumHovered, setIsDrumHovered] = React.useState(false);
  const drumIndexRef = React.useRef(drumIndex);
  React.useEffect(() => {
    drumIndexRef.current = drumIndex;
  }, [drumIndex]);

  // Keyboard ↑ / ↓ support — scoped to hover to prevent page scroll hijacking
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isDrumHovered) return;
      const currentIndex = drumIndexRef.current;
      if (e.key === 'ArrowUp') {
        if (currentIndex > 0) {
          e.preventDefault();
          setDrumIndex(p => Math.max(0, p - 1));
        }
      }
      if (e.key === 'ArrowDown') {
        if (currentIndex < models.length - 1) {
          e.preventDefault();
          setDrumIndex(p => Math.min(models.length - 1, p + 1));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDrumHovered]);

  React.useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  React.useEffect(() => {
    (async () => {
      try {
        const r = await landingApi.get();
        if (r.data) {
          const merged = { ...defaultContent, ...r.data, tagline: r.data.tagline || defaultContent.tagline, custom_sections: r.data.custom_sections || defaultContent.custom_sections || [] };
          setContent(merged);
          setEditedContent(JSON.parse(JSON.stringify(merged)));
        }
      } catch { }
    })();
  }, []);


  const generateId = () => 'sec-' + Math.random().toString(36).substring(2, 9);

  // ── Scroll-reveal refs (IntersectionObserver, GPU-only, 60fps) ──
  const visionRef = useScrollReveal<HTMLDivElement>({ threshold: 0.1 });
  const pillarsRef = useStaggerReveal({ stagger: 90, threshold: 0.08 });
  const drumRef = useScrollReveal<HTMLDivElement>({ threshold: 0.08 });
  const customRef = useScrollReveal<HTMLDivElement>({ threshold: 0.06 });
  const actionCardsRef = useStaggerReveal({ stagger: 120, threshold: 0.1 });

  const drumCylinderRef = React.useRef<HTMLDivElement>(null);


  React.useEffect(() => {
    const el = drumRef.current;
    if (!el) return;

    let lastScrollTime = 0;
    const scrollCooldown = 500; // ms cooldown for distinct scroll ticks

    const handleWheel = (e: WheelEvent) => {
      const now = Date.now();
      const deltaY = e.deltaY;
      const currentIndex = drumIndexRef.current;

      // Ignore extremely minor ticks (momentum scroll filter)
      if (Math.abs(deltaY) < 6) return;

      if (deltaY > 0) {
        // Scrolling down
        if (currentIndex < models.length - 1) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            setDrumIndex(idx => Math.min(models.length - 1, idx + 1));
            lastScrollTime = now;
          }
        }
      } else if (deltaY < 0) {
        // Scrolling up
        if (currentIndex > 0) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            setDrumIndex(idx => Math.max(0, idx - 1));
            lastScrollTime = now;
          }
        }
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartEditing = () => { setEditedContent(JSON.parse(JSON.stringify(content))); setIsEditing(true); };
  const handleCancelEditing = () => { setIsEditing(false); setEditedContent(JSON.parse(JSON.stringify(content))); };
  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      await landingApi.save(editedContent);
      setContent(JSON.parse(JSON.stringify(editedContent)));
      setIsEditing(false);
      toast.success('Landing page updated!');
    } catch { toast.error('Failed to save. Must be administrator.'); }
    finally { setIsSaving(false); }
  };
  const handleFieldChange = (key: keyof LandingContent, value: string) => setEditedContent(p => ({ ...p, [key]: value }));
  const handlePillarChange = (idx: number, key: 'title' | 'description', value: string) => {
    setEditedContent(p => { const np = [...p.pillars]; np[idx] = { ...np[idx], [key]: value }; return { ...p, pillars: np }; });
  };
  const handleAddSection = () => setEditedContent(p => ({ ...p, custom_sections: [...(p.custom_sections || []), { id: generateId(), title: 'New Custom Section', subsections: [] }] }));
  const handleRemoveSection = (id: string) => setEditedContent(p => ({ ...p, custom_sections: (p.custom_sections || []).filter(s => s.id !== id) }));
  const handleAddSubsection = (sectionId: string) => setEditedContent(p => ({ ...p, custom_sections: (p.custom_sections || []).map(s => s.id === sectionId ? { ...s, subsections: [...s.subsections, { title: 'New Subsection', content: 'Enter description here...' }] } : s) }));
  const handleRemoveSubsection = (sectionId: string, subIdx: number) => setEditedContent(p => ({ ...p, custom_sections: (p.custom_sections || []).map(s => s.id === sectionId ? { ...s, subsections: s.subsections.filter((_, i) => i !== subIdx) } : s) }));
  const handleCustomSectionTitleChange = (sectionId: string, title: string) => setEditedContent(p => ({ ...p, custom_sections: (p.custom_sections || []).map(s => s.id === sectionId ? { ...s, title } : s) }));
  const handleSubsectionChange = (sectionId: string, subIdx: number, key: 'title' | 'content', value: string) =>
    setEditedContent(p => ({ ...p, custom_sections: (p.custom_sections || []).map(s => { if (s.id !== sectionId) return s; const ns = [...s.subsections]; ns[subIdx] = { ...ns[subIdx], [key]: value }; return { ...s, subsections: ns }; }) }));

  const pillarsList = isEditing ? editedContent.pillars : content.pillars;
  const customSectionsList = isEditing ? (editedContent.custom_sections || []) : (content.custom_sections || []);
  const CardWrapper = isEditing ? 'div' : Link;

  return (
    <>
      {showWelcome && <WelcomeLanding onComplete={() => setShowWelcome(false)} />}
      <div className={`h-screen w-full overflow-y-auto scroll-premium transition-colors duration-200 relative flex flex-col page-enter ${isEditing ? 'pb-24' : ''}`}
        onScroll={handleScroll}
        style={{ background: theme === 'dark' ? 'linear-gradient(135deg, #070e1a 0%, #0a1628 60%, #0d2137 100%)' : 'linear-gradient(135deg, #d3dbe3 0%, #b8c6d4 60%, #9eafc1 100%)' }}>

      {/* ── Decorative background ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Soft Shifting Aurora Orbs (Maintains ambient lighting) */}
        {theme === 'dark' ? (
          <>
            <div className="absolute top-[-10%] right-[10%] w-[800px] h-[800px] rounded-full opacity-[0.15] animate-aurora-1 mix-blend-screen"
              style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.3) 0%, rgba(56,189,248,0.1) 40%, transparent 70%)', filter: 'blur(80px)' }} />
            <div className="absolute bottom-[-15%] left-[-10%] w-[700px] h-[700px] rounded-full opacity-[0.15] animate-aurora-2 mix-blend-screen"
              style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.3) 0%, rgba(13,148,136,0.1) 40%, transparent 70%)', filter: 'blur(80px)' }} />
          </>
        ) : (
          <>
            <div className="absolute top-[-10%] right-[10%] w-[800px] h-[800px] rounded-full opacity-[0.18] animate-aurora-1"
              style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, transparent 70%)', filter: 'blur(80px)' }} />
            <div className="absolute bottom-[-15%] left-[-10%] w-[700px] h-[700px] rounded-full opacity-[0.15] animate-aurora-2"
              style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.15) 0%, transparent 70%)', filter: 'blur(80px)' }} />
          </>
        )}

        {/* 3D Perspective Virtual Runway Grid at Bottom Center (Scroll-controlled visibility) */}
        <div
          ref={runwayRef}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1800px] h-[550px] pointer-events-none"
          style={{
            opacity: theme === 'dark' ? 0.85 : 0.65,
            transition: 'opacity 0.2s ease-out',
            perspective: '500px',
          }}
        >
          <div className="w-full h-full origin-bottom" style={{ transform: 'rotateX(80deg)' }}>
            {/* Grid texture that moves vertically */}
            <div className="absolute inset-0 runway-grid-texture" />
            
            {/* Landing center stripes that scroll fast */}
            <div className="absolute top-0 bottom-0 left-1/2 w-4 -translate-x-1/2 runway-centerline-texture" />
            
            {/* Left Edge flashing runway lights (amber & blue beacons) */}
            <div className="absolute top-0 bottom-0 left-[18%] w-[1px] flex flex-col justify-between items-center py-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={`w-2.5 h-2.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} />
              ))}
            </div>
            
            {/* Right Edge flashing runway lights */}
            <div className="absolute top-0 bottom-0 right-[18%] w-[1px] flex flex-col justify-between items-center py-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={`w-2.5 h-2.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        </div>

        {/* Left Side: Airspeed Tape (Primary Flight Display HUD style) */}
        <div className="absolute left-4 md:left-8 top-1/4 bottom-1/4 w-14 border-r border-sky-500/15 flex flex-col pr-2 pointer-events-none select-none opacity-30 dark:opacity-45">
          <div className="h-full w-full relative overflow-hidden">
            <div className="absolute inset-0 flex flex-col justify-between py-6 animate-hud-scroll">
              {[240, 220, 200, 180, 160, 140, 120, 100].map(val => (
                <div key={val} className="flex items-center gap-1.5 justify-end">
                  <span className="text-[9px] font-mono text-sky-400/50">{val}</span>
                  <div className="w-2.5 h-[1px] bg-sky-500/30" />
                </div>
              ))}
            </div>
          </div>
          {/* Active speed marker box */}
          <div className="absolute left-full top-1/2 -translate-y-1/2 flex items-center pl-1">
            <div className="w-0 h-0 border-y-[5px] border-y-transparent border-l-[6px] border-l-teal-400" />
            <span className="text-[10px] font-mono font-black text-teal-400 bg-slate-950/80 px-1.5 py-0.5 border border-teal-500/40 rounded shadow-md">
              145 KT
            </span>
          </div>
          {/* HUD Label */}
          <div className="text-[9px] font-mono font-black text-sky-400/30 text-right pr-2 mt-2">SPD</div>
        </div>

        {/* Right Side: Altitude Tape (Primary Flight Display HUD style) */}
        <div className="absolute right-4 md:right-8 top-1/4 bottom-1/4 w-14 border-l border-sky-500/15 flex flex-col pl-2 pointer-events-none select-none opacity-30 dark:opacity-45">
          <div className="h-full w-full relative overflow-hidden">
            <div className="absolute inset-0 flex flex-col justify-between py-6 animate-hud-scroll-reverse">
              {[4500, 4000, 3500, 3000, 2500, 2000, 1500, 1000].map(val => (
                <div key={val} className="flex items-center gap-1.5 justify-start">
                  <div className="w-2.5 h-[1px] bg-sky-500/30" />
                  <span className="text-[9px] font-mono text-sky-400/50">{val}</span>
                </div>
              ))}
            </div>
          </div>
          {/* Active altitude marker box */}
          <div className="absolute right-full top-1/2 -translate-y-1/2 flex items-center pr-1">
            <span className="text-[10px] font-mono font-black text-teal-400 bg-slate-950/80 px-1.5 py-0.5 border border-teal-500/40 rounded shadow-md">
              3000 FT
            </span>
            <div className="w-0 h-0 border-y-[5px] border-y-transparent border-r-[6px] border-r-teal-400" />
          </div>
          {/* HUD Label */}
          <div className="text-[9px] font-mono font-black text-sky-400/30 text-left pl-2 mt-2">ALT</div>
        </div>


      </div>

      {/* ── TOP RUNWAY DASH ── */}
      <div className="absolute top-0 left-0 right-0 h-0.5 z-10 runway-dashes opacity-50" />

      {/* ══════ HEADER ══════ */}
      <Header
        theme={theme}
        isEditing={isEditing}
        onStartEditing={handleStartEditing}
        onCancelEditing={handleCancelEditing}
      />

      {/* ══════ MAIN CONTENT ══════ */}
      <div className="flex-1 relative">
        <div className="max-w-5xl mx-auto px-6 pt-14 pb-8 lg:pt-20 lg:pb-12 relative z-10">

          {/* ── HERO ── */}
          <div className="flex flex-col items-center text-center mb-16">
            {/* Logo badge */}
            <div className="relative mb-8 animate-scale-in group flex items-center justify-center">
              {/* Rotating Compass Dial Ring */}
              <div className="absolute -inset-10 rounded-full border border-dashed pointer-events-none animate-spin-slow"
                   style={{ borderColor: 'rgba(56, 189, 248, 0.18)' }} />
              {/* Faint Outer Ring with degree indicators */}
              <div className="absolute -inset-16 rounded-full border pointer-events-none"
                   style={{ borderColor: 'rgba(56, 189, 248, 0.08)' }}>
                {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
                  <div
                    key={deg}
                    className="absolute text-[8px] font-mono select-none"
                    style={{
                      color: 'rgba(56, 189, 248, 0.4)',
                      top: '50%',
                      left: '50%',
                      transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-72px)`,
                    }}
                  >
                    {deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : `${deg}°`}
                  </div>
                ))}
              </div>

              <div className="h-36 w-36 flex items-center justify-center rounded-[2rem] p-5 border transition-all duration-500 ease-out hover:scale-110 hover:rotate-3 hover:shadow-[0_0_60px_rgba(14,165,233,0.25)] hover:border-sky-550/40 cursor-pointer animate-float-slow z-10"
                style={{
                  background: theme === 'dark' ? 'rgba(14,165,233,0.08)' : 'rgba(14,165,233,0.06)',
                  borderColor: theme === 'dark' ? 'rgba(14,165,233,0.2)' : 'rgba(14,165,233,0.15)',
                  boxShadow: '0 0 40px rgba(14,165,233,0.12)',
                }}>
                <img src={logo} className="h-24 w-auto object-contain transition-transform duration-500 group-hover:scale-105" alt="AAI Logo" />
              </div>
            </div>

            <h1
              className="text-5xl md:text-6xl font-black tracking-tight mb-4 leading-normal py-2 px-4 transition-all duration-500 hover:scale-105 hover:-translate-y-1 cursor-default select-none animate-text-gradient"
              style={{
                background: 'linear-gradient(90deg, #0ea5e9, #34d399, #0ea5e9)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              AI @ AAI
            </h1>

            {isEditing ? (
              <div className="w-full max-w-xl mt-3 animate-scale-in">
                <p className="text-[9px] text-sky-500 font-bold uppercase tracking-wider mb-1 text-center">Edit Tagline</p>
                <input
                  type="text"
                  value={editedContent.tagline}
                  onChange={e => handleFieldChange('tagline', e.target.value)}
                  className="w-full text-center bg-transparent border-b border-sky-500/40 text-sm font-bold uppercase focus:outline-none text-sky-500 px-2 py-1.5"
                  placeholder="Branding Tagline"
                />
              </div>
            ) : (
              <p className="text-sm font-bold tracking-widest uppercase animate-fade-in-up"
                style={{ animationDelay: '300ms', color: theme === 'dark' ? '#38BDF8' : '#0a1e3f' }}>
                {content.tagline}
              </p>
            )}

            {/* FIDS strip */}
            <div className="mt-8 w-full max-w-xl animate-fade-in-up" style={{ animationDelay: '500ms' }}>
              <div className="rounded-xl border overflow-hidden"
                style={{
                  background: theme === 'dark' ? 'rgba(14,165,233,0.05)' : 'rgba(255,255,255,0.85)',
                  borderColor: theme === 'dark' ? 'rgba(14,165,233,0.12)' : 'rgba(15,23,42,0.12)',
                }}>
                <div className="px-4 py-2.5 border-b flex items-center gap-2"
                  style={{ borderColor: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.08)' }}>
                  <div className="gate-dot-green" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    AAI Intelligence Status — LIVE
                  </span>
                </div>
                <div className="grid grid-cols-3 divide-x divide-white/5">
                  {[
                    { val: 'ONLINE', label: 'RAG Engine' },
                    { val: 'INDEXED', label: 'Vector DB' },
                    { val: 'ACTIVE', label: 'AI Models' },
                  ].map((s, i) => (
                    <div key={i} className="flex flex-col items-center py-3">
                      <span className="text-[11px] font-black text-gradient-aviation">{s.val}</span>
                      <span className="text-[9px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5">{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── VISION STATEMENT ── */}
          <div
            ref={visionRef}
            className="rounded-3xl border p-8 md:p-10 mb-12 reveal reveal-scale relative overflow-hidden"
            style={{
              background: theme === 'dark' ? 'rgba(13,33,55,0.5)' : 'rgba(255,255,255,0.8)',
              borderColor: theme === 'dark' ? 'rgba(14,165,233,0.1)' : 'rgba(14,165,233,0.15)',
              backdropFilter: 'blur(12px)',
              boxShadow: theme === 'dark' ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 20px rgba(14,165,233,0.06)',
            }}>
            {/* Left accent bar */}
            <div className="absolute left-0 top-8 bottom-8 w-1 rounded-r-full"
              style={{ background: 'linear-gradient(180deg, #06B6D4, #0EA5E9, #14B8A6)' }} />
            <div className="pl-5">
              {isEditing ? (
                <div className="flex flex-col gap-4 animate-scale-in">
                  <div>
                    <p className="text-[9px] text-sky-500 font-bold uppercase tracking-wider mb-1">Vision Title</p>
                    <input type="text" value={editedContent.vision_title} onChange={e => handleFieldChange('vision_title', e.target.value)}
                      className="w-full bg-transparent border-b border-sky-500/30 px-2 py-1.5 text-lg font-extrabold focus:outline-none"
                      style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }} />
                  </div>
                  <div>
                    <p className="text-[9px] text-sky-500 font-bold uppercase tracking-wider mb-1">Vision Description</p>
                    <textarea value={editedContent.vision_description} onChange={e => handleFieldChange('vision_description', e.target.value)}
                      className="w-full bg-transparent border border-sky-500/20 rounded-xl p-3 text-sm focus:outline-none min-h-[120px] resize-none"
                      style={{ color: theme === 'dark' ? '#CBD5E1' : '#374151' }} />
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-extrabold mb-4 tracking-tight"
                    style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
                    {content.vision_title}
                  </h2>
                  <p className="text-sm leading-relaxed font-medium"
                    style={{ color: theme === 'dark' ? '#94A3B8' : '#4B5563' }}>
                    {content.vision_description}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* ── CORE PILLARS ── */}
          <div ref={pillarsRef} className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-16">
            {pillarsList.map((pillar, idx) => {
              const Icon = pillarIcons[idx] || ShieldCheckIcon;
              const accent = pillarAccents[idx] || '#0EA5E9';
              return (
                <div key={idx}
                  className="reveal reveal-scale rounded-2xl border p-6 transition-all duration-300 group relative overflow-hidden"
                  style={{
                    background: theme === 'dark' ? 'rgba(13,33,55,0.5)' : 'rgba(255,255,255,0.85)',
                    borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(226,232,240,0.8)',
                    boxShadow: theme === 'dark' ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 10px rgba(0,0,0,0.04)',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = `${accent}30`;
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px ${accent}12`;
                    (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(226,232,240,0.8)';
                    (e.currentTarget as HTMLElement).style.boxShadow = theme === 'dark' ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 10px rgba(0,0,0,0.04)';
                    (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                  }}>
                  {/* Top accent */}
                  <div className="absolute top-0 left-6 right-6 h-px"
                    style={{ background: `linear-gradient(90deg, transparent, ${accent}40, transparent)` }} />
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{ background: `${accent}12`, borderColor: `${accent}25` }}>
                      <Icon className="w-6 h-6" style={{ color: accent }} />
                    </div>
                    <div className="flex-1">
                      {isEditing ? (
                        <div className="flex flex-col gap-2 animate-scale-in">
                          <input type="text" value={pillar.title} onChange={e => handlePillarChange(idx, 'title', e.target.value)}
                            className="w-full bg-transparent border-b border-sky-500/25 text-sm font-bold focus:outline-none py-1"
                            style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }} />
                          <textarea value={pillar.description} onChange={e => handlePillarChange(idx, 'description', e.target.value)}
                            className="w-full bg-transparent border border-sky-500/15 rounded-lg p-2 text-xs focus:outline-none min-h-[70px] resize-none"
                            style={{ color: theme === 'dark' ? '#94A3B8' : '#6B7280' }} />
                        </div>
                      ) : (
                        <>
                          <h3 className="text-sm font-extrabold tracking-wide mb-2"
                            style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
                            {pillar.title}
                          </h3>
                          <p className="text-xs leading-relaxed font-medium"
                            style={{ color: theme === 'dark' ? '#64748B' : '#6B7280' }}>
                            {pillar.description}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            ref={drumRef}
            className="mb-20 reveal reveal-scale"
            onMouseEnter={() => setIsDrumHovered(true)}
            onMouseLeave={() => setIsDrumHovered(false)}
          >

            {/* Section header */}
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="h-px flex-1 max-w-[60px]" style={{ background: 'linear-gradient(to right, transparent, rgba(14,165,233,0.4))' }} />
              <h2 className="text-xl font-extrabold tracking-tight" style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
                Sovereign Model Intelligence
              </h2>
              <div className="h-px flex-1 max-w-[60px]" style={{ background: 'linear-gradient(to left, transparent, rgba(14,165,233,0.4))' }} />
            </div>
            <p className="text-xs font-medium mb-10 text-center" style={{ color: theme === 'dark' ? '#475569' : '#9CA3AF' }}>
              Our specialized open-weight &amp; regional model network — use ↑↓ keys or buttons
            </p>

            <div className="flex flex-col items-center gap-5">

              {/* ── Previous button ── */}
              <button
                onClick={scrollDrumUp}
                disabled={drumIndex === 0}
                className="flex items-center gap-1.5 px-5 py-2 rounded-full border text-xs font-bold transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed"
                style={{
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(14,165,233,0.2)',
                  background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(14,165,233,0.04)',
                  color: '#0EA5E9',
                }}
              >
                <ChevronLeftIcon className="w-3.5 h-3.5 rotate-90" />
                <span>Previous</span>
              </button>

              {/* ── Drum cylinder ── */}
              <div
                ref={drumCylinderRef}
                className="w-full max-w-2xl relative rounded-3xl border overflow-hidden"
                style={{
                  height: `${CONTAINER_HEIGHT}px`,
                  // perspective on container = shared vanishing point for all cards (true cylinder)
                  perspective: '1000px',
                  perspectiveOrigin: '50% 50%',
                  background: theme === 'dark' ? 'rgba(7,14,26,0.65)' : 'rgba(255,255,255,0.78)',
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(14,165,233,0.12)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: theme === 'dark'
                    ? '0 16px 56px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.04)'
                    : '0 16px 56px rgba(14,165,233,0.1), inset 0 1px 0 rgba(255,255,255,0.9)',
                }}
              >
                {/* Top cylinder fade — masks cards curving away at the top */}
                <div className="absolute inset-x-0 top-0 z-20 pointer-events-none" style={{
                  height: '96px',
                  background: theme === 'dark'
                    ? 'linear-gradient(to bottom, rgba(7,14,26,0.97) 0%, rgba(7,14,26,0.55) 55%, transparent 100%)'
                    : 'linear-gradient(to bottom, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.55) 55%, transparent 100%)',
                }} />
                {/* Bottom cylinder fade */}
                <div className="absolute inset-x-0 bottom-0 z-20 pointer-events-none" style={{
                  height: '96px',
                  background: theme === 'dark'
                    ? 'linear-gradient(to top, rgba(7,14,26,0.97) 0%, rgba(7,14,26,0.55) 55%, transparent 100%)'
                    : 'linear-gradient(to top, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.55) 55%, transparent 100%)',
                }} />

                {/* Active accent bar — left edge, tracks active model color */}
                <div className="absolute left-0 z-30 pointer-events-none rounded-r-full" style={{
                  top: `${(CONTAINER_HEIGHT - SLOT_HEIGHT) / 2}px`,
                  height: `${SLOT_HEIGHT}px`,
                  width: '3px',
                  background: models[drumIndex].accent,
                  boxShadow: `0 0 18px ${models[drumIndex].accent}70`,
                  transition: 'background 0.5s ease, box-shadow 0.5s ease',
                }} />
                {/* Top selection rule */}
                <div className="absolute inset-x-5 z-10 pointer-events-none" style={{
                  top: `${(CONTAINER_HEIGHT - SLOT_HEIGHT) / 2}px`,
                  height: '1px',
                  background: `linear-gradient(90deg, transparent, ${models[drumIndex].accent}45, transparent)`,
                  transition: 'background 0.5s ease',
                }} />
                {/* Bottom selection rule */}
                <div className="absolute inset-x-5 z-10 pointer-events-none" style={{
                  top: `${(CONTAINER_HEIGHT + SLOT_HEIGHT) / 2 - 1}px`,
                  height: '1px',
                  background: `linear-gradient(90deg, transparent, ${models[drumIndex].accent}45, transparent)`,
                  transition: 'background 0.5s ease',
                }} />

                {/* Card strip — position: absolute, animate via transform only (no layout) */}
                <div style={{ position: 'relative', height: '100%' }}>
                  {models.map((model, idx) => {
                    const offset = idx - drumIndex;
                    const absOffset = Math.abs(offset);
                    const isActive = absOffset === 0;
                    const modelAccentColor = theme === 'dark' ? model.accent : getLightModeAccent(model.accent);

                    // Y translation: place each card relative to the centered active slot
                    const yTranslate = offset * SLOT_HEIGHT;
                    // Cylinder tilt: cards bow away from viewer the further they are from center
                    const rotateX = offset * -12; // deg — softened for a more natural, smooth curve
                    // Depth scale: subtle shrink for depth cue
                    const scale = Math.max(0.78, 1 - absOffset * 0.075);
                    // Opacity falloff — gentler for a smoother fade
                    const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.50 : absOffset === 2 ? 0.15 : 0;

                    return (
                      <div
                        key={model.id}
                        onClick={() => !isActive && setDrumIndex(idx)}
                        style={{
                          // Fixed position — NEVER changes, eliminates layout thrash
                          position: 'absolute',
                          left: 0, right: 0,
                          top: `${(CONTAINER_HEIGHT - SLOT_HEIGHT) / 2}px`,
                          height: `${SLOT_HEIGHT}px`,
                          // ALL motion is purely transform: GPU-accelerated, zero layout cost
                          // Apple cubic-bezier(0.25, 0.46, 0.45, 0.94) = ease-out
                          transform: `translateY(${yTranslate}px) rotateX(${rotateX}deg) scale(${scale})`,
                          opacity,
                          transition: [
                            'transform 0.65s cubic-bezier(0.33, 1, 0.68, 1)',
                            'opacity   0.55s cubic-bezier(0.33, 1, 0.68, 1)',
                          ].join(', '),
                          willChange: 'transform, opacity',
                          cursor: isActive ? 'default' : 'pointer',
                          pointerEvents: absOffset > 2 ? 'none' : 'auto',
                          zIndex: 10 - absOffset,
                        }}
                      >
                        {/* Inner card surface — fixed padding, no layout animation */}
                        <div
                          className="h-full mx-4 rounded-2xl flex flex-col justify-center"
                          style={{
                            background: isActive
                              ? (theme === 'dark' ? `${model.accent}0D` : `${model.accent}08`)
                              : 'transparent',
                            border: `1px solid ${isActive ? `${model.accent}25` : 'transparent'}`,
                            padding: '28px 32px',
                            transition: 'background 0.65s cubic-bezier(0.33, 1, 0.68, 1), border-color 0.65s cubic-bezier(0.33, 1, 0.68, 1)',
                          }}
                        >
                          {/* Icon + name + badge row */}
                          <div className="flex items-center gap-4">
                            {/* Icon — fixed 64px box, scale via transform */}
                            <div
                              className="shrink-0 rounded-2xl flex items-center justify-center border"
                              style={{
                                width: '64px',
                                height: '64px',
                                flexShrink: 0,
                                background: `${model.accent}12`,
                                borderColor: `${model.accent}${isActive ? '38' : '18'}`,
                                color: modelAccentColor,
                                boxShadow: isActive ? `0 6px 20px ${model.accent}30` : 'none',
                                transform: isActive ? 'scale(1)' : 'scale(0.7)',
                                transformOrigin: 'center center',
                                transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1), box-shadow 0.6s cubic-bezier(0.33,1,0.68,1), border-color 0.5s ease',
                              }}
                            >
                              <div style={{ transform: isActive ? 'scale(1.3)' : 'scale(1)', transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1)' }}>
                                {model.icon}
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              {/* Name — fixed font size, scale via transform */}
                              <p
                                className="font-extrabold truncate"
                                style={{
                                  fontSize: '22px',
                                  transformOrigin: 'left center',
                                  transform: isActive ? 'scale(1)' : 'scale(0.68)',
                                  color: isActive ? modelAccentColor : (theme === 'dark' ? '#475569' : '#94A3B8'),
                                  transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1), color 0.55s ease',
                                }}
                              >
                                {model.name}
                              </p>
                              {/* Badge — fixed font size, scale via transform */}
                              <p
                                className="font-bold truncate"
                                style={{
                                  fontSize: '13px',
                                  marginTop: '2px',
                                  transformOrigin: 'left center',
                                  transform: isActive ? 'scale(1)' : 'scale(0.78)',
                                  color: isActive ? modelAccentColor + 'bb' : (theme === 'dark' ? '#475569' : '#94A3B8'),
                                  transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1), color 0.55s ease',
                                }}
                              >
                                {model.badge}
                              </p>
                            </div>

                            {/* ACTIVE pill — GPU-only: opacity + transform */}
                            <span
                              className="shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border"
                              style={{
                                background: `${model.accent}12`,
                                color: modelAccentColor,
                                borderColor: `${model.accent}28`,
                                opacity: isActive ? 1 : 0,
                                transform: isActive ? 'scale(1)' : 'scale(0.8)',
                                transition: 'opacity 0.55s cubic-bezier(0.33,1,0.68,1), transform 0.55s cubic-bezier(0.33,1,0.68,1)',
                              }}
                            >
                              ACTIVE
                            </span>
                          </div>

                          {/* Details section — GPU-only: opacity + translateY, fixed layout */}
                          {/* Separator line — opacity-only transition, no width/height change */}
                          <div style={{
                            height: '1px',
                            marginTop: '20px',
                            background: `${model.accent}20`,
                            opacity: isActive ? 1 : 0,
                            transition: 'opacity 0.5s cubic-bezier(0.33,1,0.68,1)',
                          }} />
                          {/* Content — opacity + translateY only (no max-height, no margin-top animation) */}
                          <div
                            style={{
                              marginTop: '16px',
                              opacity: isActive ? 1 : 0,
                              transform: isActive ? 'translateY(0px)' : 'translateY(10px)',
                              pointerEvents: isActive ? 'auto' : 'none',
                              transition: [
                                'opacity    0.55s cubic-bezier(0.33, 1, 0.68, 1) 0.05s',
                                'transform  0.55s cubic-bezier(0.33, 1, 0.68, 1) 0.05s',
                              ].join(', '),
                            }}
                          >
                            <p className="font-extrabold uppercase tracking-widest mb-2" style={{ fontSize: '12px', color: modelAccentColor }}>
                              {model.tagline}
                            </p>
                            <p className="leading-relaxed font-semibold" style={{ fontSize: '14px', color: theme === 'dark' ? '#cbd5e1' : '#334155' }}>
                              {model.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Next button ── */}
              <button
                onClick={scrollDrumDown}
                disabled={drumIndex === models.length - 1}
                className="flex items-center gap-1.5 px-5 py-2 rounded-full border text-xs font-bold transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed"
                style={{
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(14,165,233,0.2)',
                  background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(14,165,233,0.04)',
                  color: '#0EA5E9',
                }}
              >
                <span>Next</span>
                <ChevronRightIcon className="w-3.5 h-3.5 rotate-90" />
              </button>

              {/* ── Dot indicators ── */}
              <div className="flex items-center gap-2">
                {models.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setDrumIndex(i)}
                    style={{
                      width: i === drumIndex ? '24px' : '6px',
                      height: '6px',
                      borderRadius: '9999px',
                      background: i === drumIndex ? models[drumIndex].accent : (theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'),
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      transition: 'width 0.55s cubic-bezier(0.33,1,0.68,1), background 0.55s ease',
                    }}
                    title={m.name}
                  />
                ))}
              </div>

            </div>
          </div>

          {/* ── CUSTOM SECTIONS ── */}
          <div ref={customRef} className="mb-16 reveal">
            {customSectionsList.map(section => (
              <div key={section.id}
                className={`mb-10 ${isEditing ? 'border-2 border-dashed border-sky-500/20 p-6 rounded-3xl relative' : 'animate-fade-in-up'}`}>
                {isEditing && (
                  <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                    <button onClick={() => handleAddSubsection(section.id)}
                      className="px-2.5 py-1 text-[10px] font-bold text-sky-500 border border-sky-500/25 bg-sky-500/5 hover:bg-sky-500/15 rounded-lg transition-all">
                      + Add Subsection
                    </button>
                    <button onClick={() => handleRemoveSection(section.id)}
                      className="px-2.5 py-1 text-[10px] font-bold text-red-500 border border-red-500/25 bg-red-500/5 hover:bg-red-500/15 rounded-lg transition-all">
                      Delete Section
                    </button>
                  </div>
                )}

                {isEditing ? (
                  <div className="mb-5 w-[70%]">
                    <p className="text-[9px] text-sky-500 font-bold uppercase tracking-wider mb-1">Section Title</p>
                    <input type="text" value={section.title} onChange={e => handleCustomSectionTitleChange(section.id, e.target.value)}
                      className="w-full bg-transparent border-b border-sky-500/25 px-2 py-1 text-base font-bold focus:outline-none"
                      style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }} />
                  </div>
                ) : (
                  <h2 className="text-xl font-extrabold mb-6 tracking-tight flex items-center gap-2 pb-3 border-b"
                    style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A', borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(14,165,233,0.12)' }}>
                    <span className="w-1 h-5 rounded-r-full" style={{ background: 'linear-gradient(180deg, #06B6D4, #0EA5E9)' }} />
                    {section.title}
                  </h2>
                )}

                {section.subsections && section.subsections.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {section.subsections.map((sub, subIdx) => (
                      <div key={subIdx}
                        className={`relative transition-all duration-300 flex items-start gap-4 ${isEditing ? 'border border-sky-500/15 p-4 rounded-xl' : 'p-6 rounded-2xl border hover:-translate-y-1 hover:scale-[1.015] hover:shadow-[0_12px_36px_rgba(14,165,233,0.08)] dark:hover:shadow-[0_12px_36px_rgba(14,165,233,0.18)] hover:border-sky-500/30 dark:hover:border-sky-500/25'}`}
                        style={!isEditing ? {
                          background: theme === 'dark' ? 'rgba(13,33,55,0.45)' : 'rgba(244,243,239,0.6)',
                          borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(212,210,202,0.6)',
                        } : {}}>
                        {isEditing && (
                          <button onClick={() => handleRemoveSubsection(section.id, subIdx)}
                            className="absolute top-2.5 right-2.5 text-slate-400 hover:text-red-400 p-1 rounded transition-colors">
                            <XMarkIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!isEditing && (
                          <div className="p-2.5 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 animate-scale-in"
                            style={{
                              background: theme === 'dark' ? 'rgba(14,165,233,0.08)' : 'rgba(14,165,233,0.05)',
                              borderColor: theme === 'dark' ? 'rgba(14,165,233,0.15)' : 'rgba(14,165,233,0.18)',
                              color: '#0EA5E9'
                            }}>
                            {getSubsectionIcon(sub.title, subIdx)}
                          </div>
                        )}
                        <div className="flex-1">
                          {isEditing ? (
                            <div className="flex flex-col gap-2">
                              <input type="text" value={sub.title} onChange={e => handleSubsectionChange(section.id, subIdx, 'title', e.target.value)}
                                className="w-full bg-transparent border-b border-sky-500/20 text-xs font-bold focus:outline-none py-1"
                                style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }} />
                              <textarea value={sub.content} onChange={e => handleSubsectionChange(section.id, subIdx, 'content', e.target.value)}
                                className="w-full bg-transparent border border-sky-500/10 rounded-lg p-2 text-xs focus:outline-none min-h-[70px] resize-none"
                                style={{ color: theme === 'dark' ? '#94A3B8' : '#6B7280' }} />
                            </div>
                          ) : (
                            <>
                              <h4 className="text-sm font-extrabold tracking-wide mb-1.5"
                                style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>{sub.title}</h4>
                              <p className="text-xs leading-relaxed font-semibold"
                                style={{ color: theme === 'dark' ? '#94A3B8' : '#576275' }}>{sub.content}</p>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (!isEditing && (
                  <p className="text-xs italic text-center py-4" style={{ color: theme === 'dark' ? '#334155' : '#CBD5E1' }}>
                    No subsections added yet.
                  </p>
                ))}
              </div>
            ))}

            {isEditing && (
              <div className="flex justify-center mt-4 animate-scale-in">
                <button onClick={handleAddSection}
                  className="px-6 py-2.5 border-2 border-dashed text-xs font-bold rounded-xl transition-all hover:scale-105"
                  style={{ borderColor: 'rgba(14,165,233,0.3)', color: '#0EA5E9', background: 'transparent' }}>
                  + Add Custom Section
                </button>
              </div>
            )}
          </div>

          {/* ── ACTION GATEWAY CARDS ── */}
          <div
            ref={actionCardsRef}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-12"
            style={{ borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(14,165,233,0.12)' }}
          >

            {/* Chat Card */}
            <CardWrapper to="/chat"
              className={`reveal reveal-scale group flex flex-col justify-between p-8 rounded-3xl relative overflow-hidden transition-all duration-300 ${!isEditing ? 'hover:-translate-y-1.5 hover:scale-[1.015] hover:shadow-[0_20px_50px_rgba(14,165,233,0.4)]' : ''}`}
              style={{
                background: 'linear-gradient(135deg, #0EA5E9 0%, #06B6D4 60%, #14B8A6 100%)',
                boxShadow: isEditing ? 'none' : '0 8px 32px rgba(14,165,233,0.3)',
              }}>
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/8 blur-xl transition-transform duration-300 group-hover:scale-150" />
              <div className="absolute top-4 right-4 text-[9px] font-black tracking-widest text-white/50 uppercase">
                GATE A01 →
              </div>
              <div>
                <div className="h-12 w-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center mb-6">
                  <ChatBubbleLeftRightIcon className="w-6 h-6 text-white" />
                </div>
                {isEditing ? (
                  <div className="flex flex-col gap-3">
                    <input type="text" value={editedContent.chat_card_title} onChange={e => handleFieldChange('chat_card_title', e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm font-bold text-white focus:outline-none" />
                    <textarea value={editedContent.chat_card_description} onChange={e => handleFieldChange('chat_card_description', e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg p-2.5 text-xs text-white focus:outline-none min-h-[80px] resize-none" />
                  </div>
                ) : (
                  <>
                    <h3 className="text-lg font-extrabold text-white tracking-tight">{content.chat_card_title}</h3>
                    <p className="text-xs text-white/70 font-medium leading-relaxed mt-2 max-w-sm">{content.chat_card_description}</p>
                  </>
                )}
              </div>
              {!isEditing && (
                <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider mt-8 text-white group-hover:gap-2 transition-all">
                  <span>Go to Chat</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </div>
              )}
            </CardWrapper>

            {/* Documents Card */}
            <CardWrapper to="/documents"
              className={`reveal reveal-scale group flex flex-col justify-between p-8 rounded-3xl relative overflow-hidden transition-all duration-300 ${!isEditing ? 'hover:-translate-y-1.5 hover:scale-[1.015] hover:shadow-[0_20px_50px_rgba(14,165,233,0.4)]' : ''}`}
              style={{
                animationDelay: '100ms',
                background: 'linear-gradient(135deg, #0EA5E9 0%, #06B6D4 60%, #14B8A6 100%)',
                boxShadow: isEditing ? 'none' : '0 8px 32px rgba(14,165,233,0.3)',
              }}>
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/8 blur-xl transition-transform duration-300 group-hover:scale-150" />
              <div className="absolute top-4 right-4 text-[9px] font-black tracking-widest text-white/50 uppercase">
                GATE B02 →
              </div>
              <div>
                <div className="h-12 w-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center mb-6">
                  <DocumentIcon className="w-6 h-6 text-white" />
                </div>
                {isEditing ? (
                  <div className="flex flex-col gap-3">
                    <input type="text" value={editedContent.documents_card_title} onChange={e => handleFieldChange('documents_card_title', e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm font-bold text-white focus:outline-none" />
                    <textarea value={editedContent.documents_card_description} onChange={e => handleFieldChange('documents_card_description', e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg p-2.5 text-xs text-white focus:outline-none min-h-[80px] resize-none" />
                  </div>
                ) : (
                  <>
                    <h3 className="text-lg font-extrabold text-white tracking-tight">
                      {content.documents_card_title}
                    </h3>
                    <p className="text-xs text-white/70 font-medium leading-relaxed mt-2 max-w-sm">
                      {content.documents_card_description}
                    </p>
                  </>
                )}
              </div>
              {!isEditing && (
                <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider mt-8 text-white group-hover:gap-2 transition-all">
                  <span>View Library</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </div>
              )}
            </CardWrapper>
          </div>
        </div>
      </div>

      {/* ── LANDING RUNWAY (Scroll flow relative runway) ── */}
      <div className="relative w-full h-[400px] overflow-hidden flex justify-center mt-12 mb-6">
        <div className="w-[1600px] h-full origin-bottom relative border-t border-x border-sky-400/40"
             style={{
               transform: 'rotateX(75deg)',
               background: 'linear-gradient(to top, rgba(8, 17, 32, 0.95) 0%, rgba(13, 27, 42, 0.7) 100%)',
               boxShadow: '0 0 80px rgba(14, 165, 233, 0.35), inset 0 0 100px rgba(0, 0, 0, 0.95)',
             }}>
          {/* Grid texture that moves vertically */}
          <div className="absolute inset-0 runway-grid-texture opacity-80" />
          
          {/* Landing center stripes */}
          <div className="absolute top-0 bottom-0 left-1/2 w-4 -translate-x-1/2 runway-centerline-texture" />
          
          {/* Runway Edge Lines (Solid White) */}
          <div className="absolute top-0 bottom-0 left-[23%] w-1.5 bg-white/65" />
          <div className="absolute top-0 bottom-0 right-[23%] w-1.5 bg-white/65" />
          
          {/* Runway Threshold Stripes (Piano Keys) */}
          <div className="absolute bottom-6 left-[25%] right-[25%] h-16 flex justify-between pointer-events-none opacity-80">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="w-3 h-full bg-white" />
            ))}
          </div>

          {/* Runway Designation Text */}
          <div className="absolute bottom-28 left-1/2 -translate-x-1/2 text-4xl font-mono font-black text-white/45 select-none tracking-wider">
            27L
          </div>

          {/* Left Edge flashing runway lights (amber & blue beacons) */}
          <div className="absolute top-0 bottom-0 left-[22%] w-[1px] flex flex-col justify-between items-center py-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={`w-3.5 h-3.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} />
            ))}
          </div>
          
          {/* Right Edge flashing runway lights */}
          <div className="absolute top-0 bottom-0 right-[22%] w-[1px] flex flex-col justify-between items-center py-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={`w-3.5 h-3.5 rounded-full bg-sky-400 ${i % 2 === 0 ? 'animate-beacon-blue' : 'animate-beacon-amber'}`} style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </div>

      {/* ══════ FOOTER ══════ */}
      <Footer theme={theme} />


      {/* ── FLOATING SAVE BAR (Edit Mode) ── */}
      {isEditing && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-scale-in w-[90%] max-w-md">
          <div className="rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4"
            style={{
              background: theme === 'dark' ? 'rgba(10,22,40,0.95)' : 'rgba(255,255,255,0.95)',
              border: '1px solid rgba(14,165,233,0.3)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 16px 40px rgba(0,0,0,0.3), 0 0 0 1px rgba(14,165,233,0.1)',
            }}>
            <div>
              <span className="text-xs font-black tracking-wider uppercase" style={{ color: '#0EA5E9' }}>
                Edit Mode Active
              </span>
              <p className="text-[10px] text-slate-500 mt-0.5">Save to deploy changes to portal.</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleCancelEditing} disabled={isSaving}
                className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 hover:text-red-400 transition-colors">
                <XMarkIcon className="w-4 h-4" />
              </button>
              <button onClick={handleSaveChanges} disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-all disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #0EA5E9, #06B6D4)', boxShadow: '0 4px 12px rgba(14,165,233,0.3)' }}>
                {isSaving
                  ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <CheckIcon className="w-3.5 h-3.5" />}
                <span>{isSaving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default Home;
