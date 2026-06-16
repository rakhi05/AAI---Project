import React from 'react';
import { useScrollReveal, useStaggerReveal } from '../hooks/useScrollReveal';
import {
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { landingApi } from '../api/client';
import { toast } from 'react-hot-toast';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WelcomeLanding from '../components/WelcomeLanding';
import LandingHeroSection from '../components/LandingHeroSection';
import SovereignModelSection, { models } from '../components/SovereignModelSection';
import LandingBottomSection from '../components/LandingBottomSection';
import { useAuth } from '../context/AuthContext';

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

const Home: React.FC = () => {
  const { theme } = useAuth();
  const [showWelcome, setShowWelcome] = React.useState(true);

  const planeRef = React.useRef<HTMLDivElement>(null);
  const runwayRef = React.useRef<HTMLDivElement>(null);
  const lastScrollProgressRef = React.useRef(0);
  const rafIdRef = React.useRef<number | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);

  const [content, setContent] = React.useState<LandingContent>(defaultContent);
  const [editedContent, setEditedContent] = React.useState<LandingContent>(defaultContent);
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [drumIndex, setDrumIndex] = React.useState(0);
  const drumIndexRef = React.useRef(drumIndex);

  React.useEffect(() => {
    drumIndexRef.current = drumIndex;
  }, [drumIndex]);

  // Track window height for dynamic drum scaling on smaller viewports
  const [windowHeight, setWindowHeight] = React.useState(window.innerHeight);
  React.useEffect(() => {
    const handleResize = () => setWindowHeight(window.innerHeight);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scrollToModel = React.useCallback((index: number) => {
    if (!scrollContainerRef.current || !trackRef.current) return;
    const trackOffsetTop = trackRef.current.offsetTop;
    const targetScrollTop = trackOffsetTop + index * 0.6 * window.innerHeight;
    scrollContainerRef.current.scrollTo({
      top: targetScrollTop,
      behavior: 'smooth',
    });
  }, []);

  const CONTAINER_HEIGHT = Math.min(650, Math.max(380, windowHeight - 240));
  const SLOT_HEIGHT = Math.round(CONTAINER_HEIGHT * 0.64);

  const scrollDrumUp = () => {
    if (drumIndexRef.current > 0) {
      scrollToModel(drumIndexRef.current - 1);
    }
  };
  const scrollDrumDown = () => {
    if (drumIndexRef.current < models.length - 1) {
      scrollToModel(drumIndexRef.current + 1);
    }
  };

  const [isDrumHovered, setIsDrumHovered] = React.useState(false);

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

    // Calculate model index based on track position
    if (trackRef.current) {
      const trackOffsetTop = trackRef.current.offsetTop;
      const relativeScroll = target.scrollTop - trackOffsetTop;
      const activeScrollRange = 2.4 * window.innerHeight; // 4 transitions * 60vh
      
      let scrollProgress = relativeScroll / activeScrollRange;
      scrollProgress = Math.max(0, Math.min(1, scrollProgress));
      
      const newIndex = Math.round(scrollProgress * (models.length - 1));
      if (newIndex !== drumIndexRef.current) {
        setDrumIndex(newIndex);
      }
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

  // Keyboard ↑ / ↓ support — scoped to hover to prevent page scroll hijacking
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isDrumHovered) return;
      const currentIndex = drumIndexRef.current;
      if (e.key === 'ArrowUp') {
        if (currentIndex > 0) {
          e.preventDefault();
          scrollToModel(currentIndex - 1);
        }
      }
      if (e.key === 'ArrowDown') {
        if (currentIndex < models.length - 1) {
          e.preventDefault();
          scrollToModel(currentIndex + 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDrumHovered, scrollToModel]);

  // Custom Mouse Wheel and Trackpad Swipes for the Pinned Section
  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let lastScrollTime = 0;
    const scrollCooldown = 650; // ms matches transition duration

    const handleWheel = (e: WheelEvent) => {
      if (!trackRef.current) return;
      
      const trackOffsetTop = trackRef.current.offsetTop;
      const scrollTop = container.scrollTop;
      const windowHeight = window.innerHeight;
      const activeScrollRange = 2.4 * windowHeight;
      const maxTrackScroll = trackOffsetTop + activeScrollRange;

      // Check if we are currently within the pinned range
      const isPinned = scrollTop >= trackOffsetTop - 10 && scrollTop <= maxTrackScroll + 10;
      if (!isPinned) return;

      const deltaY = e.deltaY;
      if (Math.abs(deltaY) < 10) return; // ignore very tiny scroll nudges

      const currentIndex = drumIndexRef.current;
      const now = Date.now();

      if (deltaY > 0) {
        // Scrolling down
        if (currentIndex < models.length - 1) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            scrollToModel(currentIndex + 1);
            lastScrollTime = now;
          }
        }
      } else if (deltaY < 0) {
        // Scrolling up
        if (currentIndex > 0) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            scrollToModel(currentIndex - 1);
            lastScrollTime = now;
          }
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [scrollToModel]);

  // Custom Touch Swipes for Pinned Section (Mobile Devices)
  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let startY = 0;
    let lastScrollTime = 0;
    const scrollCooldown = 650; // ms

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!trackRef.current) return;

      const trackOffsetTop = trackRef.current.offsetTop;
      const scrollTop = container.scrollTop;
      const windowHeight = window.innerHeight;
      const activeScrollRange = 2.4 * windowHeight;
      const maxTrackScroll = trackOffsetTop + activeScrollRange;

      const isPinned = scrollTop >= trackOffsetTop - 10 && scrollTop <= maxTrackScroll + 10;
      if (!isPinned) return;

      const endY = e.changedTouches[0].clientY;
      const diffY = startY - endY; // positive = swipe up (scroll down), negative = swipe down (scroll up)

      if (Math.abs(diffY) < 40) return; // swipe threshold in pixels

      const currentIndex = drumIndexRef.current;
      const now = Date.now();

      if (diffY > 0) {
        // Swipe up (scroll down)
        if (currentIndex < models.length - 1) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            scrollToModel(currentIndex + 1);
            lastScrollTime = now;
          }
        }
      } else {
        // Swipe down (scroll up)
        if (currentIndex > 0) {
          e.preventDefault();
          if (now - lastScrollTime > scrollCooldown) {
            scrollToModel(currentIndex - 1);
            lastScrollTime = now;
          }
        }
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [scrollToModel]);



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

  return (
    <>
      {showWelcome && <WelcomeLanding onComplete={() => setShowWelcome(false)} />}
      <div
        ref={scrollContainerRef}
        className={`h-screen w-full overflow-y-auto scroll-premium transition-colors duration-200 relative flex flex-col page-enter ${isEditing ? 'pb-24' : ''}`}
        onScroll={handleScroll}
        style={{ background: theme === 'dark' ? 'linear-gradient(135deg, #070e1a 0%, #0a1628 60%, #0d2137 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 60%, #cbd5e1 100%)' }}>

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
        <div className="absolute left-4 md:left-8 top-1/4 bottom-1/4 w-14 border-r border-sky-500/20 dark:border-sky-500/15 flex flex-col pr-2 pointer-events-none select-none opacity-65 dark:opacity-45">
          <div className="h-full w-full relative overflow-hidden">
            <div className="absolute inset-0 flex flex-col justify-between py-6 animate-hud-scroll">
              {[240, 220, 200, 180, 160, 140, 120, 100].map(val => (
                <div key={val} className="flex items-center gap-1.5 justify-end">
                  <span className="text-[9px] font-mono text-sky-700/65 dark:text-sky-400/50 font-bold">{val}</span>
                  <div className="w-2.5 h-[1px] bg-sky-600/40 dark:bg-sky-500/30" />
                </div>
              ))}
            </div>
          </div>
          {/* Active speed marker box */}
          <div className="absolute left-full top-1/2 -translate-y-1/2 flex items-center pl-1">
            <div className="w-0 h-0 border-y-[5px] border-y-transparent border-l-[6px] border-l-teal-500 dark:border-l-teal-400" />
            <span className="text-[10px] font-mono font-black text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-950/80 px-1.5 py-0.5 border border-teal-200 dark:border-teal-500/40 rounded shadow-md">
              145 KT
            </span>
          </div>
          {/* HUD Label */}
          <div className="text-[9px] font-mono font-black text-sky-600/40 dark:text-sky-400/30 text-right pr-2 mt-2">SPD</div>
        </div>

        {/* Right Side: Altitude Tape (Primary Flight Display HUD style) */}
        <div className="absolute right-4 md:right-8 top-1/4 bottom-1/4 w-14 border-l border-sky-500/20 dark:border-sky-500/15 flex flex-col pl-2 pointer-events-none select-none opacity-65 dark:opacity-45">
          <div className="h-full w-full relative overflow-hidden">
            <div className="absolute inset-0 flex flex-col justify-between py-6 animate-hud-scroll-reverse">
              {[4500, 4000, 3500, 3000, 2500, 2000, 1500, 1000].map(val => (
                <div key={val} className="flex items-center gap-1.5 justify-start">
                  <div className="w-2.5 h-[1px] bg-sky-600/40 dark:bg-sky-500/30" />
                  <span className="text-[9px] font-mono text-sky-700/65 dark:text-sky-400/50 font-bold">{val}</span>
                </div>
              ))}
            </div>
          </div>
          {/* Active altitude marker box */}
          <div className="absolute right-full top-1/2 -translate-y-1/2 flex items-center pr-1">
            <span className="text-[10px] font-mono font-black text-teal-600 dark:text-teal-400 bg-white dark:bg-slate-950/80 px-1.5 py-0.5 border border-teal-200 dark:border-teal-500/40 rounded shadow-md">
              3000 FT
            </span>
            <div className="w-0 h-0 border-y-[5px] border-y-transparent border-r-[6px] border-r-teal-500 dark:border-r-teal-400" />
          </div>
          {/* HUD Label */}
          <div className="text-[9px] font-mono font-black text-sky-600/40 dark:text-sky-400/30 text-left pl-2 mt-2">ALT</div>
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
          <LandingHeroSection
            theme={theme}
            isEditing={isEditing}
            content={content}
            editedContent={editedContent}
            handleFieldChange={handleFieldChange as any}
            handlePillarChange={handlePillarChange}
            pillarsList={pillarsList}
            visionRef={visionRef}
            pillarsRef={pillarsRef}
          />
        </div>

        {/* 2. Pinned Scroll Track (Full viewport width to capture all scroll gestures) */}
        <div
          ref={trackRef}
          className="relative w-full"
          style={{ height: `${100 + (models.length - 1) * 60}vh` }}
        >


          {/* Sticky container that stays in the viewport */}
          <div className="sticky top-0 h-screen w-full flex flex-col justify-center items-center overflow-hidden">
            <div className="w-full max-w-5xl mx-auto px-6 relative z-10">
              <SovereignModelSection
                theme={theme}
                drumIndex={drumIndex}
                setDrumIndex={scrollToModel}
                scrollDrumUp={scrollDrumUp}
                scrollDrumDown={scrollDrumDown}
                setIsDrumHovered={setIsDrumHovered}
                SLOT_HEIGHT={SLOT_HEIGHT}
                CONTAINER_HEIGHT={CONTAINER_HEIGHT}
                drumRef={drumRef}
              />
            </div>
          </div>
        </div>

        {/* 3. Bottom Wrapper */}
        <div className="max-w-5xl mx-auto px-6 pt-14 pb-8 lg:pt-20 lg:pb-12 relative z-10">
          <LandingBottomSection
            theme={theme}
            isEditing={isEditing}
            content={content}
            editedContent={editedContent}
            customSectionsList={customSectionsList}
            customRef={customRef}
            actionCardsRef={actionCardsRef}
            handleAddSection={handleAddSection}
            handleRemoveSection={handleRemoveSection}
            handleAddSubsection={handleAddSubsection}
            handleRemoveSubsection={handleRemoveSubsection}
            handleCustomSectionTitleChange={handleCustomSectionTitleChange}
            handleSubsectionChange={handleSubsectionChange}
            handleFieldChange={handleFieldChange as any}
          />
        </div>
      </div>

      {/* ── LANDING RUNWAY (Scroll flow relative runway) ── */}
      <div className="relative w-full h-[400px] overflow-hidden flex justify-center mt-12 mb-6">
        <div className="w-[1600px] h-full origin-bottom relative border-t border-x border-sky-400/40"
             style={{
               transform: 'rotateX(75deg)',
               background: theme === 'dark' 
                 ? 'linear-gradient(to top, rgba(8, 17, 32, 0.95) 0%, rgba(13, 27, 42, 0.7) 100%)'
                 : 'linear-gradient(to top, rgba(219, 228, 238, 0.95) 0%, rgba(191, 219, 254, 0.8) 100%)',
               boxShadow: theme === 'dark'
                 ? '0 0 80px rgba(14, 165, 233, 0.35), inset 0 0 100px rgba(0, 0, 0, 0.95)'
                 : '0 0 80px rgba(14, 165, 233, 0.15), inset 0 0 100px rgba(255, 255, 255, 0.7)',
             }}>
          {/* Grid texture that moves vertically */}
          <div className="absolute inset-0 runway-grid-texture opacity-80" />
          
          {/* Landing center stripes */}
          <div className="absolute top-0 bottom-0 left-1/2 w-4 -translate-x-1/2 runway-centerline-texture" />
          
          {/* Runway Edge Lines (Solid White) */}
          <div className="absolute top-0 bottom-0 left-[23%] w-1.5 bg-slate-900/65 dark:bg-white/65" />
          <div className="absolute top-0 bottom-0 right-[23%] w-1.5 bg-slate-900/65 dark:bg-white/65" />
          
          {/* Runway Threshold Stripes (Piano Keys) */}
          <div className="absolute bottom-6 left-[25%] right-[25%] h-16 flex justify-between pointer-events-none opacity-80">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="w-3 h-full bg-slate-900 dark:bg-white" />
            ))}
          </div>

          {/* Runway Designation Text */}
          <div className="absolute bottom-28 left-1/2 -translate-x-1/2 text-4xl font-mono font-black text-slate-800/40 dark:text-white/45 select-none tracking-wider">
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
