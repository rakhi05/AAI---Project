import React from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

export interface ModelItem {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  accent: string;
  icon: React.ReactNode;
}

export const models: ModelItem[] = [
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

interface SovereignModelSectionProps {
  theme: string;
  drumIndex: number;
  setDrumIndex: (index: number) => void;
  scrollDrumUp: () => void;
  scrollDrumDown: () => void;
  setIsDrumHovered: (hovered: boolean) => void;
  SLOT_HEIGHT: number;
  CONTAINER_HEIGHT: number;
  drumRef: React.RefObject<HTMLDivElement>;
}

const SovereignModelSection: React.FC<SovereignModelSectionProps> = ({
  theme,
  drumIndex,
  setDrumIndex,
  scrollDrumUp,
  scrollDrumDown,
  setIsDrumHovered,
  SLOT_HEIGHT,
  CONTAINER_HEIGHT,
  drumRef,
}) => {
  const drumCylinderRef = React.useRef<HTMLDivElement>(null);

  return (
    <div
      ref={drumRef}
      className="reveal reveal-scale w-full"
      onMouseEnter={() => setIsDrumHovered(true)}
      onMouseLeave={() => setIsDrumHovered(false)}
    >
      {/* Section header */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 mb-2 px-4">
        <div className="hidden sm:block h-px flex-1 max-w-[60px]" style={{ background: 'linear-gradient(to right, transparent, rgba(14,165,233,0.4))' }} />
        <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-center" style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
          Sovereign Model Intelligence
        </h2>
        <div className="hidden sm:block h-px flex-1 max-w-[60px]" style={{ background: 'linear-gradient(to left, transparent, rgba(14,165,233,0.4))' }} />
      </div>
      <p className="text-xs font-medium text-center" style={{ color: theme === 'dark' ? '#475569' : '#9CA3AF', marginBottom: CONTAINER_HEIGHT < 550 ? '16px' : '40px' }}>
        Our specialized open-weight &amp; regional model network — use ↑↓ keys or buttons
      </p>

      <div className="flex flex-col items-center" style={{ gap: CONTAINER_HEIGHT < 550 ? '12px' : '20px' }}>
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

          {/* Card strip — position: absolute, animate via transform only */}
          <div style={{ position: 'relative', height: '100%' }}>
            {models.map((model, idx) => {
              const offset = idx - drumIndex;
              const absOffset = Math.abs(offset);
              const isActive = absOffset === 0;
              const modelAccentColor = theme === 'dark' ? model.accent : getLightModeAccent(model.accent);

              const yTranslate = offset * SLOT_HEIGHT;
              const rotateX = offset * -12;
              const scale = Math.max(0.78, 1 - absOffset * 0.075);
              const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.50 : absOffset === 2 ? 0.15 : 0;

              return (
                <div
                  key={model.id}
                  onClick={() => !isActive && setDrumIndex(idx)}
                  style={{
                    position: 'absolute',
                    left: 0, right: 0,
                    top: `${(CONTAINER_HEIGHT - SLOT_HEIGHT) / 2}px`,
                    height: `${SLOT_HEIGHT}px`,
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
                  <div
                    className="h-full mx-4 rounded-2xl flex flex-col justify-center"
                    style={{
                      background: isActive
                        ? (theme === 'dark' ? `${model.accent}0D` : `${model.accent}08`)
                        : 'transparent',
                      border: `1px solid ${isActive ? `${model.accent}25` : 'transparent'}`,
                      padding: CONTAINER_HEIGHT < 550 ? '16px 20px' : '28px 32px',
                      transition: 'background 0.65s cubic-bezier(0.33, 1, 0.68, 1), border-color 0.65s cubic-bezier(0.33, 1, 0.68, 1)',
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="shrink-0 rounded-2xl flex items-center justify-center border"
                        style={{
                          width: CONTAINER_HEIGHT < 550 ? '48px' : '64px',
                          height: CONTAINER_HEIGHT < 550 ? '48px' : '64px',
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
                        <div style={{ transform: isActive ? 'scale(1.2)' : 'scale(0.9)', transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1)' }}>
                          {model.icon}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          className="font-extrabold truncate"
                          style={{
                            fontSize: CONTAINER_HEIGHT < 550 ? '18px' : '22px',
                            transformOrigin: 'left center',
                            transform: isActive ? 'scale(1)' : 'scale(0.68)',
                            color: isActive ? modelAccentColor : (theme === 'dark' ? '#475569' : '#94A3B8'),
                            transition: 'transform 0.65s cubic-bezier(0.33,1,0.68,1), color 0.55s ease',
                          }}
                        >
                          {model.name}
                        </p>
                        <p
                          className="font-bold truncate"
                          style={{
                            fontSize: CONTAINER_HEIGHT < 550 ? '11px' : '13px',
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

                      <span
                        className="shrink-0 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider border"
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

                    <div style={{
                      height: '1px',
                      marginTop: CONTAINER_HEIGHT < 550 ? '12px' : '20px',
                      background: `${model.accent}20`,
                      opacity: isActive ? 1 : 0,
                      transition: 'opacity 0.5s cubic-bezier(0.33,1,0.68,1)',
                    }} />

                    <div
                      style={{
                        marginTop: CONTAINER_HEIGHT < 550 ? '10px' : '16px',
                        opacity: isActive ? 1 : 0,
                        transform: isActive ? 'translateY(0px)' : 'translateY(10px)',
                        pointerEvents: isActive ? 'auto' : 'none',
                        transition: [
                          'opacity    0.55s cubic-bezier(0.33, 1, 0.68, 1) 0.05s',
                          'transform  0.55s cubic-bezier(0.33, 1, 0.68, 1) 0.05s',
                        ].join(', '),
                      }}
                    >
                      <p className="font-extrabold uppercase tracking-widest" style={{ fontSize: CONTAINER_HEIGHT < 550 ? '10px' : '12px', color: modelAccentColor, marginBottom: CONTAINER_HEIGHT < 550 ? '4px' : '8px' }}>
                        {model.tagline}
                      </p>
                      <p className="leading-relaxed font-semibold" style={{ fontSize: CONTAINER_HEIGHT < 550 ? '12px' : '14px', color: theme === 'dark' ? '#cbd5e1' : '#334155' }}>
                        {model.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Progress Bar HUD */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-950/20 z-30 overflow-hidden">
            <div
              style={{
                height: '100%',
                width: `${((drumIndex) / (models.length - 1)) * 100}%`,
                background: `linear-gradient(90deg, ${models[0].accent}, ${models[drumIndex].accent})`,
                boxShadow: `0 0 12px ${models[drumIndex].accent}`,
                transition: 'width 0.65s cubic-bezier(0.33, 1, 0.68, 1), background 0.65s ease, box-shadow 0.65s ease',
              }}
            />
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
  );
};

export default SovereignModelSection;
