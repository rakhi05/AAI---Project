import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChatBubbleLeftRightIcon,
  DocumentIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
  PresentationChartLineIcon,
  AcademicCapIcon,
  RocketLaunchIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

interface Subsection {
  title: string;
  content: string;
}

interface CustomSection {
  id: string;
  title: string;
  subsections: Subsection[];
}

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
  custom_sections?: CustomSection[];
  chat_card_title: string;
  chat_card_description: string;
  documents_card_title: string;
  documents_card_description: string;
}

interface LandingBottomSectionProps {
  theme: string;
  isEditing: boolean;
  content: LandingContent;
  editedContent: LandingContent;
  customSectionsList: CustomSection[];
  customRef: React.RefObject<HTMLDivElement>;
  actionCardsRef: React.RefObject<HTMLDivElement>;
  handleAddSection: () => void;
  handleRemoveSection: (id: string) => void;
  handleAddSubsection: (sectionId: string) => void;
  handleRemoveSubsection: (sectionId: string, subIdx: number) => void;
  handleCustomSectionTitleChange: (sectionId: string, title: string) => void;
  handleSubsectionChange: (sectionId: string, subIdx: number, key: 'title' | 'content', value: string) => void;
  handleFieldChange: (key: 'chat_card_title' | 'chat_card_description' | 'documents_card_title' | 'documents_card_description', value: string) => void;
}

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

const LandingBottomSection: React.FC<LandingBottomSectionProps> = ({
  theme,
  isEditing,
  content,
  editedContent,
  customSectionsList,
  customRef,
  actionCardsRef,
  handleAddSection,
  handleRemoveSection,
  handleAddSubsection,
  handleRemoveSubsection,
  handleCustomSectionTitleChange,
  handleSubsectionChange,
  handleFieldChange,
}) => {
  const CardWrapper = isEditing ? ('div' as any) : Link;

  return (
    <>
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

    </>
  );
};

export default LandingBottomSection;
