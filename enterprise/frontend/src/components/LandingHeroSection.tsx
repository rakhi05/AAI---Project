import React from 'react';
import {
  ShieldCheckIcon,
  PresentationChartLineIcon,
  AcademicCapIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import logo from '../assets/logo.svg';

interface Pillar {
  title: string;
  description: string;
  color: string;
}

interface LandingContent {
  tagline: string;
  vision_title: string;
  vision_description: string;
  pillars: Pillar[];
}

interface LandingHeroSectionProps {
  theme: string;
  isEditing: boolean;
  content: LandingContent;
  editedContent: LandingContent;
  handleFieldChange: (key: 'tagline' | 'vision_title' | 'vision_description', value: string) => void;
  handlePillarChange: (idx: number, key: 'title' | 'description', value: string) => void;
  pillarsList: Pillar[];
  visionRef: React.RefObject<HTMLDivElement>;
  pillarsRef: React.RefObject<HTMLDivElement>;
}

const pillarIcons = [ShieldCheckIcon, PresentationChartLineIcon, AcademicCapIcon, RocketLaunchIcon];
const pillarAccents = ['#10B981', '#06B6D4', '#F59E0B', '#0EA5E9'];

const LandingHeroSection: React.FC<LandingHeroSectionProps> = ({
  theme,
  isEditing,
  content,
  editedContent,
  handleFieldChange,
  handlePillarChange,
  pillarsList,
  visionRef,
  pillarsRef,
}) => {
  return (
    <>
      {/* ── HERO ── */}
      <div className="flex flex-col items-center text-center mb-16">
        {/* Logo badge */}
        <div className="relative mb-8 animate-scale-in group flex items-center justify-center">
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
          className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight mb-4 leading-normal py-2 px-4 transition-all duration-500 hover:scale-105 hover:-translate-y-1 cursor-default select-none whitespace-nowrap"
        >
          <span
            className="animate-text-gradient inline-block"
            style={{
              background: 'linear-gradient(90deg, #0ea5e9, #8b5cf6, #ec4899, #f59e0b, #34d399, #0ea5e9)',
              backgroundSize: '400% auto',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            AI{' '}
            <span
              className="mx-0.5"
              style={{
                fontSize: '0.82em',
                fontWeight: 'bold',
                verticalAlign: '0.07em',
              }}
            >
              @
            </span>{' '}
            AAI
          </span>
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
    </>
  );
};

export default LandingHeroSection;
