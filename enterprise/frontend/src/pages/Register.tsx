import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import logo from '../assets/logo.svg';
import { ArrowRightIcon, LockClosedIcon, EnvelopeIcon, UserIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await register(email, password, fullName);
      toast.success('Account created successfully');
      navigate('/chat');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Registration failed');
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

      {/* Ambient orbs */}
      <div className="absolute top-1/3 right-1/4 w-96 h-96 rounded-full pointer-events-none animate-float-slow"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)', filter: 'blur(40px)' }} />
      <div className="absolute bottom-1/4 left-1/4 w-72 h-72 rounded-full pointer-events-none animate-float-slower"
        style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.06) 0%, transparent 70%)', filter: 'blur(40px)' }} />

      {/* Radar rings bottom-left */}
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] pointer-events-none opacity-15">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="absolute rounded-full border border-teal-500/30 animate-pulse-slow"
            style={{ inset: `${i * 50}px`, animationDelay: `${i * 0.5}s` }} />
        ))}
      </div>

      {/* Runway dash top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 runway-dashes opacity-40" />

      {/* ── LEFT PANEL: Form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-full max-w-md animate-slide-in-left">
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

            {/* Badge */}
            <div className="absolute top-0 right-0">
              <span className="inline-block px-3 py-1 text-[8px] font-extrabold tracking-widest uppercase text-white rounded-bl-xl"
                style={{ background: 'linear-gradient(135deg, #10B981, #14B8A6)' }}>
                Research Preview
              </span>
            </div>

            {/* Header */}
            <div className="flex flex-col items-center mb-8">
              <div className="h-14 w-14 flex items-center justify-center rounded-2xl p-2 border border-emerald-500/10 mb-5"
                style={{ background: 'rgba(16,185,129,0.08)', boxShadow: '0 0 24px rgba(16,185,129,0.12)' }}>
                <img src={logo} className="h-full w-auto object-contain" alt="AAI Logo" />
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight text-center drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)]">
                Create Account
              </h2>
              <p className="text-[10px] font-bold tracking-widest uppercase mt-1.5 text-center animate-pulse" style={{ color: '#10B981' }}>
                AAI Intelligence Platform
              </p>
              {/* Mobile system status badge */}
              <div className="lg:hidden mt-4 flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold tracking-wide animate-pulse-slow">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>System: Live & Online</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Full Name */}
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none z-10" />
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder=" "
                  autoComplete="name"
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-emerald-500/50 focus:bg-emerald-500/5 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-emerald-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-emerald-400">
                  Full Name
                </label>
              </div>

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
                  autoComplete="new-password"
                  className="peer w-full pl-10 pr-4 pt-5 pb-1.5 rounded-xl text-sm font-medium text-white bg-white/5 border border-white/8 transition-all duration-200 outline-none focus:border-emerald-500/50 focus:bg-emerald-500/5 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
                <label className="absolute left-10 transition-all duration-200 pointer-events-none text-[10px] font-bold text-emerald-400 top-1.5 translate-y-0 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-xs peer-placeholder-shown:font-semibold peer-placeholder-shown:text-slate-500 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-emerald-400">
                  Password
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full py-3.5 mt-2 text-sm font-bold tracking-wide rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #F59E0B 100%)', boxShadow: '0 4px 14px rgba(16,185,129,0.25)' }}
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-6 text-center border-t border-white/6">
              <p className="text-sm text-slate-500">
                Already have an account?{' '}
                <Link to="/login" className="font-bold transition-colors duration-150"
                  style={{ color: '#10B981' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#34D399')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#10B981')}>
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <p className="text-center text-[10px] text-slate-600 mt-5 font-medium tracking-wide">
            Airports Authority of India — Sovereign AI Infrastructure
          </p>
        </div>
      </div>

      {/* ── RIGHT PANEL (visual info) ── */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative animate-slide-in-right">
        <div className="flex items-center gap-3 animate-fade-in">
          <div className="h-10 w-10 bg-white/10 rounded-xl border border-white/15 flex items-center justify-center p-1.5">
            <img src={logo} className="h-full w-auto object-contain" alt="AAI" />
          </div>
          <div>
            <p className="text-white font-bold text-sm tracking-tight">AAI Circulars Hub</p>
            <p className="text-emerald-400/80 text-[9px] font-bold tracking-widest uppercase">AI @ AAI Platform</p>
          </div>
        </div>

        <div className="animate-fade-in-up delay-200">
          <h1 className="text-4xl font-black tracking-tight leading-tight mb-4">
            <span className="text-white">Join the Sovereign</span><br />
            <span className="text-gradient-aviation" style={{ background: 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #F59E0B 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Aviation Intelligence
            </span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed max-w-sm mb-8">
            Empower your team with AI-driven circular analysis, real-time document indexing, and intelligent compliance reasoning.
          </p>

          {/* Feature list with staggered delay */}
          <div className="space-y-4">
            {[
              { icon: '✦', color: '#10B981', text: 'Instant access to AAI circular intelligence' },
              { icon: '⬡', color: '#14B8A6', text: 'Multi-model RAG-powered document search' },
              { icon: '◈', color: '#F59E0B', text: 'Secure, sovereign AI infrastructure' },
              { icon: '◉', color: '#EF4444', text: 'Real-time vector indexing pipeline' },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3 text-sm animate-fade-in-up" style={{ animationDelay: `${350 + i * 150}ms` }}>
                <span className="font-bold text-xs" style={{ color: f.color }}>{f.icon}</span>
                <span className="text-slate-400 font-medium">{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="animate-fade-in delay-500">
          <p className="text-slate-600 text-xs font-medium">
            Airports Authority of India — Empowering 440+ Airports Nationwide
          </p>
        </div>
      </div>

    </div>
  );
};

export default Register;
