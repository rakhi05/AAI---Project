import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.svg';

interface FooterProps {
  theme: string;
}

const Footer: React.FC<FooterProps> = ({ theme }) => {
  return (
    <footer className="mt-auto border-t transition-colors duration-200 relative z-10"
            style={{
              background: theme === 'dark' ? 'rgba(7,14,26,0.6)' : 'rgba(241,245,249,0.7)',
              borderColor: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(14,165,233,0.1)',
              backdropFilter: 'blur(16px)',
            }}>
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-6">
          {/* Column 1: AAI Info */}
          <div className="md:col-span-1 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 flex items-center justify-center bg-sky-500/10 rounded p-1 border border-sky-500/20">
                <img src={logo} className="h-full w-auto" alt="AAI Logo" />
              </div>
              <span className="text-xs font-bold tracking-wide" style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
                AI @ AAI
              </span>
            </div>
            <p className="text-[11px] leading-relaxed font-semibold text-slate-500">
              Sovereign Aviation Intelligence Portal. Empowers officers and airspace engineers with advanced local LLMs, deep regulatory search, and RAG pipelines.
            </p>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Status: Operational</span>
            </div>
          </div>

          {/* Column 2: Sovereign Models */}
          <div>
            <span className="text-[10px] font-extrabold tracking-wider uppercase text-slate-400 block mb-4">
              Sovereign Models
            </span>
            <ul className="space-y-2 text-[11px] font-semibold text-slate-500">
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">RNJ (Ramanujan Engine)</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Sarvam Indic Native</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Llama 3 Instruct</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Gemma 2 Operational</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Mistral Parser</span></li>
            </ul>
          </div>

          {/* Column 3: Navigation */}
          <div>
            <span className="text-[10px] font-extrabold tracking-wider uppercase text-slate-400 block mb-4">
              Resources
            </span>
            <ul className="space-y-2 text-[11px] font-semibold text-slate-500">
              <li><Link to="/chat" className="hover:text-sky-400 transition-colors">Aviation Chat Console</Link></li>
              <li><Link to="/documents" className="hover:text-sky-400 transition-colors">Circulars Library</Link></li>
              <li><Link to="/ocr-ablation" className="hover:text-sky-400 transition-colors">OCR Ablation Lab</Link></li>
            </ul>
          </div>

          {/* Column 4: Help & Security */}
          <div>
            <span className="text-[10px] font-extrabold tracking-wider uppercase text-slate-400 block mb-4">
              Security & Support
            </span>
            <ul className="space-y-2 text-[11px] font-semibold text-slate-500">
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Security Directives</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">System Helpdesk</span></li>
              <li><span className="hover:text-sky-400 transition-colors cursor-pointer">Developer Contact</span></li>
            </ul>
          </div>
        </div>

        <div className="border-t pt-5 flex flex-col sm:flex-row items-center justify-between gap-4"
             style={{ borderColor: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(14,165,233,0.08)' }}>
          <span className="text-[10px] font-medium text-slate-500 text-center sm:text-left">
            © 2026 Airports Authority of India (AAI). Developed under sovereign digital airspace guidelines.
          </span>
          <div className="flex items-center gap-4 text-[10px] font-bold text-slate-500">
            <span className="hover:text-sky-400 cursor-pointer">Security Policy</span>
            <span>·</span>
            <span className="hover:text-sky-400 cursor-pointer">Terms of Use</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
