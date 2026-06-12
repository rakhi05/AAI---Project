import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import logo from '../assets/logo.svg';
import { ArrowRightIcon, LockClosedIcon, EnvelopeIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/chat');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden relative page-enter"
         style={{ background: 'linear-gradient(135deg, #0b0f19 0%, #151e33 45%, #2a2035 80%, #3d1c31 100%)' }}>

      {/* Floating Back Button */}
      <Link to="/"
            className="absolute top-6 left-6 z-50 flex items-center gap-1.5 px-3.5 py-2 rounded-xl border transition-all text-xs font-bold bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/20 hover:scale-105"
            title="Back to Home Portal">
        <ChevronLeftIcon className="w-4 h-4" />
        <span>Back to Portal</span>
      </Link>

      {/* ── Ambient orbs ── */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full pointer-events-none animate-float-slow"
           style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)', filter: 'blur(40px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full pointer-events-none animate-float-slower"
           style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.06) 0%, transparent 70%)', filter: 'blur(40px)' }} />

      {/* Radar rings */}
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] pointer-events-none opacity-20">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="absolute rounded-full border border-teal-500/30 animate-pulse-slow"
               style={{ inset: `${i * 40}px`, animationDelay: `${i * 0.4}s` }} />
        ))}
      </div>

      {/* Runway dashes top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 runway-dashes opacity-40" />

      {/* ── LEFT PANEL: Visual ── */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative animate-slide-in-left">
        {/* Top branding */}
        <div className="flex items-center gap-3 animate-fade-in">
          <div className="h-10 w-10 bg-white/10 rounded-xl border border-white/15 flex items-center justify-center p-1.5">
            <img src={logo} className="h-full w-auto object-contain" alt="AAI" />
          </div>
          <div>
            <p className="text-white font-bold text-sm tracking-tight">Airports Authority of India</p>
            <p className="text-emerald-400/80 text-[9px] font-bold tracking-widest uppercase">Official Aviation Portal</p>
          </div>
        </div>

        {/* Center hero */}
        <div className="animate-fade-in-up delay-200">
          <h1 className="text-3xl font-black tracking-tight leading-tight mb-3">
            <span className="text-white">AAI Circulars</span><br />
            <span className="text-gradient-aviation" style={{ background: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #F59E0B 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Information Hub
            </span>
          </h1>
          <p className="text-slate-400 text-xs leading-relaxed max-w-sm mb-6">
            Secure, centralized RAG platform for searching and managing official Airports Authority of India circulars and compliance documents.
          </p>

          {/* Key Portal Features */}
          <div className="space-y-3">
            {[
              { title: 'Centralized SOPs', desc: 'Instant access to official operating procedures.' },
              { title: 'RAG Search', desc: 'Semantic queries across all digitized manuals.' },
              { title: 'Secure Access', desc: 'Role-based authentication & data protection.' },
            ].map((f, i) => (
              <div key={i} className="flex gap-2.5 animate-fade-in-up" style={{ animationDelay: `${300 + i * 100}ms` }}>
                <span className="font-bold text-sm mt-0.5" style={{ color: '#10B981' }}>✦</span>
                <div>
                  <h4 className="text-slate-200 text-xs font-bold tracking-wide uppercase">{f.title}</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5 leading-normal">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom branding / legal */}
        <div className="animate-fade-in delay-500 text-slate-500 text-xs font-medium">
          <p>© {new Date().getFullYear()} Airports Authority of India. All rights reserved.</p>
        </div>
      </div>

      {/* ── RIGHT PANEL: Form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative">
        <div className="w-full max-w-md animate-slide-in-right">
          {/* Card */}
          <div className="relative rounded-3xl p-8 sm:p-10 overflow-hidden transition-all duration-300 hover:shadow-[0_32px_80px_rgba(16,185,129,0.12),0_0_0_1px_rgba(16,185,129,0.15)] hover:border-white/12"
               style={{
                 background: 'rgba(11,20,35,0.8)',
                 border: '1px solid rgba(255,255,255,0.08)',
                 boxShadow: '0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(16,185,129,0.08)',
                 backdropFilter: 'blur(24px)',
               }}>

            {/* Top accent line */}
            <div className="absolute top-0 left-8 right-8 h-px"
                 style={{ background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.6), transparent)' }} />

            {/* Logo */}
            <div className="flex flex-col items-center mb-8">
              <div className="relative mb-5">
                <div className="h-16 w-16 flex items-center justify-center rounded-2xl p-2 border border-emerald-500/10"
                     style={{ background: 'rgba(16,185,129,0.08)', boxShadow: '0 0 24px rgba(16,185,129,0.12)' }}>
                  <img src={logo} className="h-full w-auto object-contain" alt="AAI Logo" />
                </div>
                <div className="absolute -inset-2 rounded-3xl animate-radar-ring"
                     style={{ border: '1px solid rgba(16,185,129,0.15)' }} />
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight text-center drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)]">
                Sign In
              </h2>
              <p className="text-[10px] font-bold tracking-widest uppercase mt-1.5 text-center animate-pulse"
                 style={{ color: '#10B981' }}>
                Airports Authority of India Circulars Hub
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
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-emerald-500/50 focus:bg-emerald-500/5 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-emerald-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-emerald-400">
                  Email Address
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
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-emerald-500/50 focus:bg-emerald-500/5 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-emerald-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-emerald-400">
                  Password
                </label>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full py-3.5 mt-2 text-sm font-bold tracking-wide rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #F59E0B 100%)', boxShadow: '0 4px 14px rgba(16,185,129,0.25)' }}
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to AAI Platform</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-6 text-center border-t border-white/6">
              <p className="text-sm text-slate-500">
                Don't have an account?{' '}
                <Link to="/register" className="font-bold transition-colors duration-150"
                      style={{ color: '#10B981' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#34D399')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#10B981')}>
                  Create an account
                </Link>
              </p>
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

export default Login;
