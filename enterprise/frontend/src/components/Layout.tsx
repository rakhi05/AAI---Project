import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ChatBubbleLeftRightIcon,
  DocumentIcon,
  ArrowLeftOnRectangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HomeIcon,
  CpuChipIcon,
  SignalIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import logo from '../assets/logo.svg';

const Layout: React.FC = () => {
  const { user, logout, isLoading, theme, toggleTheme } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem('sidebar-collapsed') === 'true'
  );
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 60%, #0d2137 100%)' }}>
        {/* Radar animation */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-6">
          <div className="absolute inset-0 rounded-full border border-sky-500/15" />
          <div className="absolute inset-4 rounded-full border border-sky-500/20" />
          <div className="absolute inset-8 rounded-full border border-sky-500/25" />
          <div
            className="absolute inset-0 rounded-full animate-radar-ring"
            style={{
              background: 'conic-gradient(from 0deg, transparent 270deg, rgba(14,165,233,0.3) 360deg)',
            }}
          />
          <div className="relative z-10 h-12 w-12 flex items-center justify-center bg-white/10 rounded-xl border border-white/10 backdrop-blur-sm p-1.5">
            <img src={logo} className="h-full w-auto object-contain" alt="AAI" />
          </div>
        </div>
        <p className="text-sky-400/80 text-xs font-bold tracking-widest uppercase animate-pulse">
          Initializing AAI Platform...
        </p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const handleLogout = () => { logout(); navigate('/login'); };
  const toggleSidebar = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  };

  const navItems = [
    { path: '/', icon: HomeIcon, label: 'Home Portal', tag: 'HUB', exact: true },
    { path: '/chat', icon: ChatBubbleLeftRightIcon, label: 'Chat Assistant', tag: 'AI' },
    { path: '/documents', icon: DocumentIcon, label: 'Document Library', tag: 'DOC' },
    { path: '/ocr-ablation', icon: CpuChipIcon, label: 'OCR Ablation', tag: 'LAB' },
  ];

  const getInitials = (name: string) =>
    name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  return (
    <div className="h-screen flex overflow-hidden" style={{ background: '#eaf0f6' }}>

      {/* ──────────── SIDEBAR ──────────── */}
      <aside
        className={`relative flex flex-col z-20 shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? 'w-[72px]' : 'w-[260px]'
          } animate-slide-in-left`}
        style={{
          background: 'linear-gradient(180deg, #080f1e 0%, #0a1628 50%, #0c1e38 100%)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          boxShadow: '4px 0 32px rgba(0,0,0,0.5)',
        }}
      >
        {/* Top runway accent line */}
        <div className="absolute top-0 left-0 right-0 h-0.5"
          style={{ background: 'linear-gradient(90deg, transparent, #0EA5E9 50%, transparent)' }} />

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-8 z-30 h-6 w-6 rounded-full flex items-center justify-center
                     border border-sky-500/30 text-sky-400 hover:text-white
                     transition-all duration-200 hover:scale-110"
          style={{ background: '#0a1628', boxShadow: '0 0 12px rgba(14,165,233,0.2)' }}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed
            ? <ChevronRightIcon className="w-3 h-3" />
            : <ChevronLeftIcon className="w-3 h-3" />}
        </button>

        {/* Logo + Branding */}
        <div className={`flex items-center gap-3 px-4 py-5 border-b border-white/5 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="h-9 w-9 flex items-center justify-center bg-white/10 rounded-xl
                          border border-white/15 backdrop-blur-sm shrink-0 p-1"
            style={{ boxShadow: '0 0 16px rgba(14,165,233,0.15)' }}>
            <img src={logo} className="h-7 w-auto object-contain" alt="AAI Logo" />
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold tracking-tight text-gradient-white leading-none">
                AAI Circulars Hub
              </h1>
              <p className="text-[9px] font-bold mt-0.5 tracking-widest uppercase"
                style={{ color: '#38BDF8' }}>
                AI @ AAI Platform
              </p>
            </div>
          )}
        </div>

        {/* FIDS Clock strip */}
        {!isCollapsed && (
          <div className="px-4 py-2 border-b border-white/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <SignalIcon className="w-3 h-3 text-sky-400" />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">System Time</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-sky-400/90 tracking-wider">
                {timeStr}
              </span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scroll-premium">
          {!isCollapsed && (
            <p className="px-3 text-[9px] font-bold uppercase tracking-widest mb-3"
              style={{ color: 'rgba(148,163,184,0.4)' }}>
              Navigation
            </p>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center rounded-xl transition-all duration-200 relative group
                  ${isCollapsed ? 'justify-center py-3 px-0' : 'gap-3 px-3 py-3'}
                  ${isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:text-slate-100'
                  }`}
                style={isActive ? {
                  background: 'rgba(14,165,233,0.14)',
                  boxShadow: 'inset 0 0 0 1px rgba(14,165,233,0.2)',
                } : undefined}
              >
                {/* Active runway accent */}
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r-full"
                    style={{ background: 'linear-gradient(180deg, #06B6D4, #0EA5E9)' }} />
                )}

                {/* Icon with gate tag */}
                <div className="relative shrink-0">
                  <Icon className={`w-5 h-5 transition-all duration-200 ${isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-200'
                    }`} />
                  {isCollapsed && (
                    <span className="absolute -top-1.5 -right-1.5 text-[7px] font-black px-0.5 rounded"
                      style={{
                        background: isActive ? '#0EA5E9' : 'rgba(148,163,184,0.2)',
                        color: isActive ? '#fff' : '#94A3B8',
                      }}>
                      {item.tag}
                    </span>
                  )}
                </div>

                {!isCollapsed && (
                  <>
                    <span className="text-sm font-semibold tracking-wide flex-1">{item.label}</span>
                    <span className="text-[8px] font-black tracking-widest px-1.5 py-0.5 rounded"
                      style={{
                        background: isActive ? 'rgba(14,165,233,0.2)' : 'rgba(148,163,184,0.08)',
                        color: isActive ? '#38BDF8' : 'rgba(148,163,184,0.4)',
                      }}>
                      {item.tag}
                    </span>
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User + Controls */}
        <div className="p-3 border-t border-white/5">
          {/* User card */}
          <div className={`flex items-center rounded-xl p-2.5 mb-3 ${isCollapsed ? 'justify-center' : 'gap-3'}`}
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{
                background: 'linear-gradient(135deg, #0EA5E9 0%, #14B8A6 100%)',
                boxShadow: '0 0 12px rgba(14,165,233,0.3)',
              }}>
              {getInitials(user.full_name || user.email)}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-200 truncate">
                  {user.full_name || 'Active User'}
                </p>
                <p className="text-[10px] truncate font-medium" style={{ color: '#38BDF8' }}>
                  {user.email}
                </p>
              </div>
            )}
          </div>



          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`flex items-center rounded-xl text-slate-400 hover:text-sky-400 hover:bg-white/5 w-full text-xs font-medium
              transition-all duration-200 mb-2
              ${isCollapsed ? 'justify-center py-2.5' : 'gap-3 px-3 py-2.5'}`}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <SunIcon className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <MoonIcon className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            {!isCollapsed && <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className={`flex items-center rounded-xl text-slate-400 hover:text-red-400 w-full text-xs font-medium
              transition-all duration-200 hover:bg-red-500/8
              ${isCollapsed ? 'justify-center py-2.5' : 'gap-3 px-3 py-2.5'}`}
            title="Sign Out"
          >
            <ArrowLeftOnRectangleIcon className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>

        {/* Bottom runway dashes */}
        <div className="h-0.5 runway-dashes opacity-30" />
      </aside>

      {/* ──────────── MAIN CONTENT ──────────── */}
      <main className="flex-1 relative overflow-hidden flex flex-col h-full bg-[#eaf0f6] dark:bg-[#070e1a] transition-colors duration-300">
        <div key={location.pathname} className="flex-1 flex flex-col overflow-hidden page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
