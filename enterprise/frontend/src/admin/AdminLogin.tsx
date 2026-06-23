import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import logo from '../assets/logo.svg';
import { ArrowRightIcon, LockClosedIcon, EnvelopeIcon, ChevronLeftIcon, ShieldExclamationIcon } from '@heroicons/react/24/outline';

const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedEmail = email.trim().toLowerCase();

    setIsLoading(true);
    try {
      const loggedInUser = await login(formattedEmail, password);
      if (loggedInUser && !loggedInUser.is_admin) {
        logout();
        toast.error('Access Denied: Standard accounts cannot enter the Editor Workspace.');
        return;
      }
      toast.success('Admin Console Authenticated');
      navigate('/admin/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Admin login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden relative page-enter"
         style={{ background: 'linear-gradient(135deg, #090e18 0%, #0d1627 45%, #1c142c 80%, #2e0e24 100%)' }}>

      {/* Floating Back Button */}
      <Link to="/"
            className="absolute top-6 left-6 z-50 flex items-center gap-1.5 px-3.5 py-2 rounded-xl border transition-all text-xs font-bold bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/20 hover:scale-105"
            title="Back to Home Portal">
        <ChevronLeftIcon className="w-4 h-4" />
        <span>Back to Portal</span>
      </Link>

      {/* ── Ambient orbs ── */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full pointer-events-none animate-float-slow"
           style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.08) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full pointer-events-none animate-float-slower"
           style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.05) 0%, transparent 70%)', filter: 'blur(50px)' }} />

      {/* Radar rings */}
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] pointer-events-none opacity-20">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="absolute rounded-full border border-sky-500/20 animate-pulse-slow"
               style={{ inset: `${i * 40}px`, animationDelay: `${i * 0.4}s` }} />
        ))}
      </div>

      {/* Runway dashes top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 runway-dashes opacity-40" />

      {/* ── LEFT PANEL: Visual Info ── */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative animate-slide-in-left">
        {/* Top branding */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-white/10 rounded-xl border border-white/15 flex items-center justify-center p-1.5">
            <img src={logo} className="h-full w-auto object-contain" alt="AAI" />
          </div>
          <div>
            <p className="text-white font-bold text-sm tracking-tight">Airports Authority of India</p>
            <p className="text-sky-400/80 text-[9px] font-bold tracking-widest uppercase">Admin Workspace</p>
          </div>
        </div>

        {/* Center hero */}
        <div className="animate-fade-in-up delay-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="px-2.5 py-1 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-400 font-mono text-[9px] font-extrabold uppercase tracking-widest">
              Restricted Console
            </div>
          </div>
          <h1 className="text-3xl font-black tracking-tight leading-tight mb-3">
            <span className="text-white">AAI Web Editor</span><br />
            <span className="text-gradient-aviation" style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #22d3ee 50%, #d946ef 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Sovereign Console
            </span>
          </h1>
          <p className="text-slate-400 text-xs leading-relaxed max-w-sm mb-6">
            Authorized admin panel for managing and designing the public landing page layout, operations blocks, and information banners.
          </p>

          {/* Key Portal Features */}
          <div className="space-y-3">
            {[
              { title: 'Canva-style Editor', desc: 'Modify sections in real-time with responsive viewport simulators.' },
              { title: 'Double Verification', desc: 'Secure PIN protection on save to avoid accidental publishing errors.' },
              { title: 'Whitelisted Isolation', desc: 'Isolated system only accessible to validated aviation officers.' },
            ].map((f, i) => (
              <div key={i} className="flex gap-2.5 animate-fade-in-up" style={{ animationDelay: `${300 + i * 100}ms` }}>
                <span className="font-bold text-sm mt-0.5" style={{ color: '#0ea5e9' }}>✦</span>
                <div>
                  <h4 className="text-slate-200 text-xs font-bold tracking-wide uppercase">{f.title}</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5 leading-normal">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom branding / legal */}
        <div className="text-slate-500 text-xs font-medium">
          <p>© {new Date().getFullYear()} Airports Authority of India. Security Level 3 Access.</p>
        </div>
      </div>

      {/* ── RIGHT PANEL: Form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative">
        <div className="w-full max-w-md animate-slide-in-right">
          <div className="relative rounded-3xl p-8 sm:p-10 overflow-hidden transition-all duration-300 border border-white/5 bg-[#09111e]/90 shadow-[0_32px_80px_rgba(0,0,0,0.7)] backdrop-blur-3xl">

            {/* Top pink/blue accent line */}
            <div className="absolute top-0 left-8 right-8 h-px"
                 style={{ background: 'linear-gradient(90deg, transparent, rgba(14,165,233,0.6), transparent)' }} />

            {/* Logo */}
            <div className="flex flex-col items-center mb-8">
              <div className="relative mb-5">
                <div className="h-16 w-16 flex items-center justify-center rounded-2xl p-2 border border-sky-500/10 bg-sky-500/5 shadow-[0_0_24px_rgba(14,165,233,0.12)]">
                  <img src={logo} className="h-full w-auto object-contain" alt="AAI Logo" />
                </div>
                <div className="absolute -inset-2 rounded-3xl animate-radar-ring border border-sky-500/15" />
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight text-center">
                Admin Console
              </h2>
              <p className="text-[9px] font-black tracking-widest uppercase mt-1.5 text-center text-sky-400">
                EDITOR / ADMINISTRATOR LOGIN
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="relative">
                <EnvelopeIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none z-10" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder=" "
                  autoComplete="email"
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-sky-500/50 focus:bg-sky-500/5 focus:ring-4 focus:ring-sky-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-sky-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-sky-400">
                  Authorized Admin Email
                </label>
              </div>

              {/* Password */}
              <div className="relative">
                <LockClosedIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none z-10" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder=" "
                  autoComplete="current-password"
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-sky-500/50 focus:bg-sky-500/5 focus:ring-4 focus:ring-sky-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-sky-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-sky-400">
                  Password
                </label>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full py-3.5 mt-2 text-sm font-bold tracking-wide rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 50%, #d946ef 100%)', boxShadow: '0 4px 14px rgba(14,165,233,0.25)' }}
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>Verifying Access...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Admin Dashboard</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Note */}
            <div className="mt-8 pt-5 border-t border-white/5 text-center flex items-center justify-center gap-2 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
              <ShieldExclamationIcon className="w-4 h-4 text-rose-500" />
              <span>Aviation Security Clearance Required</span>
            </div>
          </div>

          {/* Bottom note */}
          <p className="text-center text-[10px] text-slate-600 mt-5 font-medium tracking-wide">
            Airports Authority of India — Sovereign AI Infrastructure
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
