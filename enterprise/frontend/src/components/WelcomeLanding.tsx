import React, { useEffect, useState, useRef } from 'react';
import logo from '../assets/logo.svg';

interface WelcomeLandingProps {
  onComplete: () => void;
}

const WelcomeLanding: React.FC<WelcomeLandingProps> = ({ onComplete }) => {
  const [fadeOut, setFadeOut] = useState(false);
  const [renderAnimations, setRenderAnimations] = useState(false);

  const progressBarRef = useRef<HTMLDivElement>(null);
  const statusTextRef = useRef<HTMLSpanElement>(null);
  const percentTextRef = useRef<HTMLSpanElement>(null);

  // Defer heavy animation layers to let page load/stabilize first
  useEffect(() => {
    const timer = setTimeout(() => {
      setRenderAnimations(true);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const duration = 4800; // Total duration of the splash screen
    const startTime = performance.now();
    let animationFrameId: number;

    const updateProgress = (now: number) => {
      const elapsed = now - startTime;
      const progressPercent = Math.min((elapsed / duration) * 100, 100);

      // Direct DOM manipulation to bypass React virtual DOM updates and prevent layout thrashing
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${progressPercent}%`;
      }
      if (percentTextRef.current) {
        percentTextRef.current.innerText = `${Math.floor(progressPercent)}%`;
      }
      if (statusTextRef.current) {
        let statusText = 'Clearing runway and flight path...';
        let statusColorClass = 'text-sky-400';
        
        if (progressPercent > 30 && progressPercent <= 60) {
          statusText = 'Establishing communication with Air Traffic Control...';
          statusColorClass = 'text-cyan-400';
        } else if (progressPercent > 60 && progressPercent <= 85) {
          statusText = 'Calibrating cockpit instruments and flight databases...';
          statusColorClass = 'text-teal-400';
        } else if (progressPercent > 85) {
          statusText = 'Welcome Captain, secure landing complete. Welcome to the portal!';
          statusColorClass = 'text-emerald-400 font-extrabold';
        }

        statusTextRef.current.innerText = statusText;
        statusTextRef.current.className = `${statusColorClass} tracking-wider transition-all duration-300`;
      }

      if (elapsed < duration) {
        animationFrameId = requestAnimationFrame(updateProgress);
      } else {
        triggerFadeOut();
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerFadeOut = () => {
    setFadeOut(true);
    // Wait for the fade-out CSS transition to complete (700ms) before unmounting
    setTimeout(() => {
      onComplete();
    }, 700);
  };

  const handleSkip = () => {
    triggerFadeOut();
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-[#070e1a] flex flex-col justify-between overflow-hidden p-6 md:p-12 transition-all duration-700 ease-in-out ${
        fadeOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-1 scale-100'
      }`}
      style={{
        background: 'linear-gradient(135deg, #050b14 0%, #070e1a 50%, #0c1c2f 100%)',
      }}
    >
      {/* ── Background Radar Grid & Sweeper (Deferred) ── */}
      {renderAnimations && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden transition-opacity duration-700 ease-out animate-welcome-fade-in">
          {/* Glowing Radar concentric rings */}
          <div className="absolute w-[300px] h-[300px] rounded-full border border-sky-500/5" />
          <div className="absolute w-[500px] h-[500px] rounded-full border border-sky-500/10" />
          <div className="absolute w-[700px] h-[700px] rounded-full border border-sky-500/[0.04]" />
          <div className="absolute w-[900px] h-[900px] rounded-full border border-sky-500/[0.02]" />

          {/* Diagonal axes */}
          <div className="absolute w-full h-[1px] bg-sky-500/[0.05]" />
          <div className="absolute h-full w-[1px] bg-sky-500/[0.05]" />
          <div className="absolute w-full h-[1px] bg-sky-500/[0.03] rotate-45" />
          <div className="absolute w-full h-[1px] bg-sky-500/[0.03] -rotate-45" />

          {/* Conic Radar Sweep Beam */}
          <div className="absolute w-[700px] h-[700px] rounded-full animate-radar-sweep pointer-events-none"
            style={{
              background: 'conic-gradient(from 0deg, rgba(14,165,233,0.12) 0%, rgba(14,165,233,0.03) 20%, transparent 50%)',
            }}
          />

          {/* Flight Route Map (SVG) */}
          <svg className="absolute w-full h-full opacity-40" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice">
            {/* Gradients */}
            <defs>
              <linearGradient id="route-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#06B6D4" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Paths for flight routes with line-drawing animation */}
            <path id="del-bom" d="M380,160 Q280,220 220,320" fill="none" stroke="url(#route-gradient)" strokeWidth="1.5" strokeDasharray="6, 4" className="animate-route-draw" />
            <path id="del-ccu" d="M380,160 Q580,150 780,220" fill="none" stroke="url(#route-gradient)" strokeWidth="1.5" strokeDasharray="6, 4" className="animate-route-draw" />
            <path id="del-blr" d="M380,160 Q320,320 350,480" fill="none" stroke="url(#route-gradient)" strokeWidth="1.5" strokeDasharray="6, 4" className="animate-route-draw" />
            <path id="bom-maa" d="M220,320 Q450,420 680,440" fill="none" stroke="url(#route-gradient)" strokeWidth="1.5" strokeDasharray="6, 4" className="animate-route-draw" />
            <path id="ccu-maa" d="M780,220 Q750,330 680,440" fill="none" stroke="url(#route-gradient)" strokeWidth="1.5" strokeDasharray="6, 4" className="animate-route-draw" />

            {/* City Nodes */}
            {/* Delhi */}
            <circle cx="380" cy="160" r="5" fill="#0EA5E9" />
            <circle cx="380" cy="160" r="12" fill="none" stroke="#0EA5E9" strokeWidth="1" opacity="0.5">
              <animate attributeName="r" values="8;18;8" dur="2.5s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.5;0;0.5" dur="2.5s" repeatCount="indefinite" />
            </circle>
            <text x="368" y="165" textAnchor="end" fill="#38bdf8" className="text-[10px] font-bold tracking-wider opacity-80 font-mono">DEL / DELHI</text>

            {/* Mumbai */}
            <circle cx="220" cy="320" r="5" fill="#0EA5E9" />
            <text x="208" y="325" textAnchor="end" fill="#38bdf8" className="text-[10px] font-bold tracking-wider opacity-80 font-mono">BOM / MUMBAI</text>

            {/* Kolkata */}
            <circle cx="780" cy="220" r="5" fill="#0EA5E9" />
            <text x="792" y="225" textAnchor="start" fill="#38bdf8" className="text-[10px] font-bold tracking-wider opacity-80 font-mono">CCU / KOLKATA</text>

            {/* Bengaluru */}
            <circle cx="350" cy="480" r="5" fill="#0EA5E9" />
            <text x="338" y="485" textAnchor="end" fill="#38bdf8" className="text-[10px] font-bold tracking-wider opacity-80 font-mono">BLR / BENGALURU</text>

            {/* Chennai */}
            <circle cx="680" cy="440" r="5" fill="#0EA5E9" />
            <text x="692" y="445" textAnchor="start" fill="#38bdf8" className="text-[10px] font-bold tracking-wider opacity-80 font-mono">MAA / CHENNAI</text>

            {/* Active flights moving along routes — smooth spline easing, staggered */}
            <circle r="3.5" fill="#22d3ee" opacity="0.9">
              <animateMotion dur="6s" repeatCount="indefinite" begin="0s" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1" path="M380,160 Q280,220 220,320" />
            </circle>
            <circle r="3.5" fill="#22d3ee" opacity="0.9">
              <animateMotion dur="7.5s" repeatCount="indefinite" begin="1.2s" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1" path="M380,160 Q580,150 780,220" />
            </circle>
            <circle r="3.5" fill="#22d3ee" opacity="0.9">
              <animateMotion dur="7s" repeatCount="indefinite" begin="0.6s" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1" path="M380,160 Q320,320 350,480" />
            </circle>
            <circle r="3.5" fill="#22d3ee" opacity="0.9">
              <animateMotion dur="6.5s" repeatCount="indefinite" begin="1.8s" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1" path="M220,320 Q450,420 680,440" />
            </circle>
          </svg>
        </div>
      )}

      {/* ── TOP SECTION: Welcome Branding ── */}
      <div className="w-full flex flex-col items-center z-10 select-none animate-welcome-fade-in">
        {/* Logo and Seal */}
        <div className="relative mb-5">
          <div className="h-24 w-24 flex items-center justify-center rounded-3xl p-3 border border-sky-500/20 bg-sky-950/20 backdrop-blur-md"
            style={{ boxShadow: '0 0 30px rgba(14,165,233,0.15)' }}>
            <img src={logo} className="h-16 w-auto object-contain" alt="AAI Logo" />
          </div>
          <div className="absolute -inset-2 rounded-3xl border border-sky-400/10 animate-radar-ring" />
        </div>

        {/* Text Headers */}
        <div className="text-center font-sans">
          <span className="text-sky-500 text-[10px] md:text-xs font-black tracking-[0.3em] uppercase block mb-1">
            AIRPORTS AUTHORITY OF INDIA
          </span>
          <h1 className="text-gradient-aviation text-2xl md:text-4xl font-black tracking-wider uppercase">
            Sovereign Intelligence Portal
          </h1>
          <p className="text-slate-400/80 text-[10px] md:text-[11px] font-semibold tracking-widest font-mono mt-1">
            AIRSPACE GUIDANCE & POLICY REASONING GRID
          </p>
        </div>
      </div>

      {/* ── CENTER SECTION: Runway & Aircraft Takeoff (Deferred) ── */}
      <div className="flex-1 flex items-center justify-center z-10 relative my-6">
        {renderAnimations && (
          <div className="relative w-[180px] h-[320px] flex items-center justify-center transition-opacity duration-700 ease-out animate-welcome-fade-in">
            {/* Runway Graphics */}
            <svg className="absolute w-[140px] h-[300px] overflow-visible" viewBox="0 0 100 300" fill="none">
              {/* Runway Outline in 3D Perspective */}
              <path d="M42,0 L58,0 L76,300 L24,300 Z" fill="rgba(11,22,40,0.4)" stroke="rgba(14,165,233,0.25)" strokeWidth="1.5" />
              
              {/* Runway Center Line dashes */}
              <line x1="50" y1="10" x2="50" y2="290" stroke="rgba(245,158,11,0.5)" strokeWidth="2.5" strokeDasharray="8, 14" />
              
              {/* Runway Side Lights left */}
              <circle cx="43.5" cy="20" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0s' }} />
              <circle cx="41.5" cy="80" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.2s' }} />
              <circle cx="38.5" cy="140" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.4s' }} />
              <circle cx="34.5" cy="200" r="2.5" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.6s' }} />
              <circle cx="29.5" cy="260" r="2.5" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.8s' }} />

              {/* Runway Side Lights right */}
              <circle cx="56.5" cy="20" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0s' }} />
              <circle cx="58.5" cy="80" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.2s' }} />
              <circle cx="61.5" cy="140" r="2" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.4s' }} />
              <circle cx="65.5" cy="200" r="2.5" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.6s' }} />
              <circle cx="70.5" cy="260" r="2.5" fill="#0ea5e9" className="runway-light-seq" style={{ animationDelay: '0.8s' }} />

              {/* Threshold bars (green) */}
              <line x1="26" y1="295" x2="42" y2="295" stroke="#10b981" strokeWidth="2.5" />
              <line x1="58" y1="295" x2="74" y2="295" stroke="#10b981" strokeWidth="2.5" />
            </svg>

            {/* Plane Container with CSS takeoff animation */}
            <div className="absolute w-12 h-12 flex items-center justify-center animate-plane-takeoff pointer-events-none">
              {/* Sleek airplane silhouette with glowing exhaust trail */}
              <div className="relative">
                <svg className="w-12 h-12 text-[#38bdf8] welcome-plane-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L14 19v-5.5L21 16z" />
                </svg>
                {/* Engines thruster glow */}
                <div className="absolute bottom-1 left-[15px] w-2 h-4 rounded-full bg-cyan-400 blur-[3px] opacity-80 animate-pulse" />
                <div className="absolute bottom-1 right-[15px] w-2 h-4 rounded-full bg-cyan-400 blur-[3px] opacity-80 animate-pulse" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM SECTION: Progress & Welcome State ── */}
      <div className="w-full max-w-lg mx-auto flex flex-col items-center z-10">
        {/* Terminal Logs ticker */}
        <div className="w-full flex items-center justify-between mb-2 px-1 font-mono text-[9px] md:text-xs">
          <span ref={statusTextRef} className="text-sky-400 tracking-wider transition-all duration-300">
            Clearing runway and flight path...
          </span>
          <span ref={percentTextRef} className="text-sky-500 font-bold tracking-widest shrink-0">
            0%
          </span>
        </div>

        {/* Progress Bar Container */}
        <div className="w-full h-1.5 bg-slate-900 rounded-full border border-white/5 overflow-hidden">
          <div
            ref={progressBarRef}
            className="h-full rounded-full relative overflow-hidden"
            style={{
              width: '0%',
              background: 'linear-gradient(90deg, #0ea5e9 0%, #22d3ee 50%, #34d399 100%)',
            }}
          >
            {/* Shimmer overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer-move_1s_infinite_linear]" />
          </div>
        </div>

        {/* Action Skip Trigger */}
        <button
          onClick={handleSkip}
          className="px-6 py-2 rounded-full border border-sky-500/25 bg-sky-950/20 backdrop-blur-md hover:bg-sky-500/10 hover:border-sky-500/40 active:scale-95 transition-all text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400 mt-6 cursor-pointer"
          style={{ boxShadow: '0 4px 15px rgba(0,0,0,0.4)' }}
        >
          Skip to Portal &rarr;
        </button>

        {/* Regulatory Authority Subtext */}
        <p className="text-slate-500 text-[8px] tracking-[0.2em] font-mono mt-8 uppercase text-center opacity-60">
          Secured Gateway. ISO 27001 Airspace Compliance standards apply.
        </p>
      </div>
    </div>
  );
};

export default WelcomeLanding;
