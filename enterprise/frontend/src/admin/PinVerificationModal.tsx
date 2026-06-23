import React, { useState } from 'react';
import { XMarkIcon, ShieldCheckIcon, KeyIcon, LockClosedIcon } from '@heroicons/react/24/outline';

interface PinVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (credentials: { password?: string; pin?: string }) => Promise<void>;
  isPublishing: boolean;
}

const PinVerificationModal: React.FC<PinVerificationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isPublishing,
}) => {
  const [method, setMethod] = useState<'pin' | 'password'>('pin');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (method === 'pin') {
        if (!pin.trim()) {
          setErrorMsg('PIN number is required');
          return;
        }
        await onConfirm({ pin: pin.trim() });
      } else {
        if (!password.trim()) {
          setErrorMsg('Account password is required');
          return;
        }
        await onConfirm({ password: password.trim() });
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Verification failed. Please check credentials.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-sky-500/25 bg-[#0b1322] p-6 text-left shadow-2xl transition-all animate-scale-in">
        {/* Glow effect */}
        <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-sky-500/10 border border-sky-500/20">
              <ShieldCheckIcon className="w-6 h-6 text-sky-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">Security Authorization</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Publish Live Changes</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg border border-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed mb-5">
          You are about to push changes live to the Airports Authority of India landing page. Please verify your credentials to confirm.
        </p>

        {/* Method tabs */}
        <div className="flex rounded-xl bg-slate-900/80 p-1 mb-5 border border-white/5">
          <button
            type="button"
            onClick={() => { setMethod('pin'); setErrorMsg(''); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
              method === 'pin' 
                ? 'bg-sky-500/10 text-sky-400 shadow-sm border border-sky-500/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyIcon className="w-3.5 h-3.5" />
            <span>PIN Number</span>
          </button>
          <button
            type="button"
            onClick={() => { setMethod('password'); setErrorMsg(''); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
              method === 'password' 
                ? 'bg-sky-500/10 text-sky-400 shadow-sm border border-sky-500/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LockClosedIcon className="w-3.5 h-3.5" />
            <span>Password</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {method === 'pin' ? (
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                Admin Authorization PIN
              </label>
              <input
                type="password"
                maxLength={6}
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 4-6 digit PIN"
                className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-center tracking-[0.25em] focus:outline-none transition-all duration-200 bg-slate-950 border border-white/10 text-white focus:border-sky-500/50"
                disabled={isPublishing}
                required
              />
            </div>
          ) : (
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                Account Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium focus:outline-none transition-all duration-200 bg-slate-950 border border-white/10 text-white focus:border-sky-500/50"
                disabled={isPublishing}
                required
              />
            </div>
          )}

          {errorMsg && (
            <p className="text-[10px] font-bold text-rose-500 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl text-center">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPublishing}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/5 active:scale-[0.98] transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPublishing || (method === 'pin' ? !pin : !password)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white active:scale-[0.98] transition-all disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #0ea5e9, #06b6d4)' }}
            >
              {isPublishing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <span>Publish Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PinVerificationModal;
