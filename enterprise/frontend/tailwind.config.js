/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // AAI Aviation Design System
        aviation: {
          navy:    '#0A1628',
          runway:  '#0D2137',
          steel:   '#112240',
          cockpit: '#0F1C36',
        },
        fids: {
          cyan:    '#06B6D4',
          sky:     '#0EA5E9',
          teal:    '#14B8A6',
          aqua:    '#22D3EE',
        },
        terminal: {
          green:   '#10B981',
          amber:   '#F59E0B',
          red:     '#EF4444',
          slate:   '#94A3B8',
        },
        // Legacy primary kept for backward compat
        primary: {
          50:  '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Outfit', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'runway-gradient': 'linear-gradient(135deg, #0A1628 0%, #0D2137 50%, #0F1C36 100%)',
        'fids-gradient':   'linear-gradient(90deg, #06B6D4 0%, #0EA5E9 50%, #14B8A6 100%)',
        'terminal-glass':  'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
        'cockpit-dark':    'linear-gradient(180deg, #0A1628 0%, #070f1d 100%)',
        'gate-card':       'linear-gradient(135deg, rgba(14,165,233,0.08) 0%, rgba(6,182,212,0.04) 100%)',
      },
      boxShadow: {
        'aviation':   '0 8px 32px rgba(14,165,233,0.08), 0 2px 8px rgba(0,0,0,0.3)',
        'fids':       '0 0 24px rgba(6,182,212,0.12), 0 1px 3px rgba(0,0,0,0.4)',
        'runway':     '0 4px 16px rgba(14,165,233,0.15)',
        'glass':      '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)',
        'glow-teal':  '0 0 20px rgba(14,184,166,0.25)',
        'glow-sky':   '0 0 20px rgba(14,165,233,0.25)',
        'glow-amber': '0 0 20px rgba(245,158,11,0.25)',
        'premium':    '0 20px 60px rgba(0,0,0,0.15), 0 4px 16px rgba(0,0,0,0.1)',
      },
      animation: {
        'radar-pulse':    'radarPulse 3s ease-in-out infinite',
        'runway-blink':   'runwayBlink 1.2s ease-in-out infinite',
        'fids-scroll':    'fidsScroll 20s linear infinite',
        'altitude-rise':  'altitudeRise 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'gate-open':      'gateOpen 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
        'signal-pulse':   'signalPulse 2s ease-in-out infinite',
        'data-flicker':   'dataFlicker 0.15s ease-in-out',
        'sweep':          'radarSweep 4s linear infinite',
        'float':          'float 6s ease-in-out infinite',
      },
      keyframes: {
        radarPulse: {
          '0%, 100%': { opacity: '0.3', transform: 'scale(1)' },
          '50%':      { opacity: '0.7', transform: 'scale(1.05)' },
        },
        runwayBlink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.3' },
        },
        fidsScroll: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        altitudeRise: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        gateOpen: {
          from: { opacity: '0', transform: 'scale(0.92)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        signalPulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(14,165,233,0.4)' },
          '50%':      { boxShadow: '0 0 0 8px rgba(14,165,233,0)' },
        },
        dataFlicker: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.8' },
        },
        radarSweep: {
          '0%':   { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
    },
  },
  plugins: [],
}
