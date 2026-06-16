import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PencilIcon, XMarkIcon, ArrowRightIcon, SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import logo from '../assets/logo.svg';

interface HeaderProps {
  theme: string;
  isEditing?: boolean;
  onStartEditing?: () => void;
  onCancelEditing?: () => void;
}

const Header: React.FC<HeaderProps> = ({
  theme: propTheme,
  isEditing = false,
  onStartEditing,
  onCancelEditing,
}) => {
  const { user, logout, theme, toggleTheme } = useAuth();

  const getInitials = (name: string) =>
    name
      ? name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
      : 'U';

  return (
    <header className="sticky top-0 z-40 transition-colors duration-200"
      style={{
        background: theme === 'dark' ? 'rgba(7,14,26,0.85)' : 'rgba(244,243,239,0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: theme === 'dark' ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(14,165,233,0.1)',
      }}>
      <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-8 w-8 flex items-center justify-center bg-sky-500/10 rounded-lg p-1 border border-sky-500/20">
            <img src={logo} className="h-6 w-auto object-contain" alt="AAI Logo" />
          </div>
          <div>
            <span className="text-xs font-bold tracking-wide animate-fade-in" style={{ color: theme === 'dark' ? '#E2E8F0' : '#0F172A' }}>
              AI @ AAI
            </span>
            <span className="hidden sm:inline-block mx-2 text-slate-400/40">|</span>
            <span className="hidden sm:inline-block text-[10px] font-bold tracking-widest uppercase text-slate-400">
              Aviation Intelligence Hub
            </span>
          </div>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
            style={{
              borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(14,165,233,0.2)',
              color: theme === 'dark' ? '#F59E0B' : '#0EA5E9',
              background: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(14,165,233,0.03)',
            }}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <SunIcon className="w-4 h-4 text-amber-400" />
            ) : (
              <MoonIcon className="w-4 h-4 text-sky-500" />
            )}
          </button>

          {/* Admin Edit Controls */}
          {user?.is_admin && onStartEditing && onCancelEditing && (
            <button
              onClick={isEditing ? onCancelEditing : onStartEditing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all"
              style={
                isEditing
                  ? { borderColor: 'rgba(239,68,68,0.3)', color: '#EF4444', background: 'rgba(239,68,68,0.06)' }
                  : {
                    borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(14,165,233,0.2)',
                    color: theme === 'dark' ? '#94A3B8' : '#0EA5E9',
                    background: 'transparent',
                  }
              }
            >
              {isEditing ? (
                <>
                  <XMarkIcon className="w-3.5 h-3.5" />
                  <span>Exit Edit</span>
                </>
              ) : (
                <>
                  <PencilIcon className="w-3.5 h-3.5" />
                  <span>Edit Page</span>
                </>
              )}
            </button>
          )}

          {/* User Profile / Access Actions */}
          {user ? (
            <>
              <div className="hidden md:flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}>
                  {getInitials(user.full_name || user.email)}
                </div>
                <span className="text-xs font-semibold" style={{ color: theme === 'dark' ? '#CBD5E1' : '#374151' }}>
                  {user.full_name || 'User'}
                </span>
              </div>
              <Link to="/chat"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-all hover:scale-105"
                style={{ background: 'linear-gradient(135deg, #0EA5E9, #06B6D4)', boxShadow: '0 4px 12px rgba(14,165,233,0.3)' }}>
                <span>Go to Console</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
              <button onClick={logout}
                className="text-xs font-bold text-slate-400 hover:text-red-400 transition-colors px-2 py-1.5">
                Sign Out
              </button>
            </>
          ) : (
            <Link to="/login"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-all hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #0EA5E9, #06B6D4)', boxShadow: '0 4px 12px rgba(14,165,233,0.3)' }}>
              <span>Sign In</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
