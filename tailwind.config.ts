import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        /* Core backgrounds */
        background:   '#020609',
        sidebar:      '#030810',
        card:         '#060d18',
        'card-hover': '#0a1628',

        /* Neon palette */
        'neon-green':  '#00ff88',
        'btc-orange':  '#f7931a',
        'cyber-gold':  '#ffd700',
        'neon-blue':   '#00d4ff',
        'neon-purple': '#bf7fff',

        /* Legacy purple accent kept for component compat */
        accent: {
          DEFAULT: '#00ff88',
          light:   '#33ff9f',
          dark:    '#00cc66',
        },
        'accent-blue': {
          DEFAULT: '#00d4ff',
          light:   '#33ddff',
          dark:    '#0099cc',
        },

        /* Subtle border */
        border: 'rgba(0,255,136,0.10)',
      },

      fontFamily: {
        sans:     ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono:     ['Orbitron', 'Space Mono', 'monospace'],
        orbitron: ['Orbitron', 'monospace'],
        grotesk:  ['Space Grotesk', 'sans-serif'],
      },

      backgroundImage: {
        'gradient-radial':  'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':   'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'gradient-cyber':   'linear-gradient(135deg, #00ff88 0%, #00d4ff 100%)',
        'gradient-orange':  'linear-gradient(135deg, #f7931a 0%, #ff6b35 100%)',
        'gradient-gold':    'linear-gradient(135deg, #ffd700 0%, #f7931a 100%)',
        'gradient-dark':    'linear-gradient(135deg, #030810 0%, #020609 100%)',
        'gradient-card':    'linear-gradient(140deg, #060d18 0%, #050e1a 100%)',
        /* Retained purple for backward compat */
        'gradient-purple':  'linear-gradient(135deg, #7c3aed 0%, #3b82f6 100%)',
      },

      animation: {
        'fade-in':       'fadeIn 0.3s ease-in-out',
        'slide-in':      'slideIn 0.3s ease-in-out',
        'slide-up':      'slideUp 0.4s ease-out',
        'pulse-slow':    'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'float':         'float 4s ease-in-out infinite',
        'glow-pulse':    'glowPulse 2s ease-in-out infinite',
        'scan':          'scanDown 10s linear infinite',
        'flicker':       'flicker 6s ease-in-out infinite',
        'data-stream':   'dataStream 8s linear infinite',
        'border-glow':   'borderGlow 2.5s ease-in-out infinite',
      },

      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%':   { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%':     { transform: 'translateY(-8px)' },
        },
        glowPulse: {
          '0%,100%': { boxShadow: '0 0 5px rgba(0,255,136,0.2)' },
          '50%':     { boxShadow: '0 0 25px rgba(0,255,136,0.6), 0 0 50px rgba(0,255,136,0.2)' },
        },
        flicker: {
          '0%,94%,100%': { opacity: '1' },
          '95%,99%':     { opacity: '0.85' },
          '97%':         { opacity: '0.95' },
        },
        dataStream: {
          '0%':   { transform: 'translateY(-100%)', opacity: '0' },
          '10%':  { opacity: '1' },
          '90%':  { opacity: '0.5' },
          '100%': { transform: 'translateY(200%)', opacity: '0' },
        },
        borderGlow: {
          '0%,100%': { borderColor: 'rgba(0,255,136,0.15)', boxShadow: '0 0 5px rgba(0,255,136,0.08)' },
          '50%':     { borderColor: 'rgba(0,255,136,0.5)',  boxShadow: '0 0 20px rgba(0,255,136,0.28)' },
        },
      },

      boxShadow: {
        'glow-green':  '0 0 12px rgba(0,255,136,0.4), 0 0 40px rgba(0,255,136,0.12)',
        'glow-orange': '0 0 12px rgba(247,147,26,0.4), 0 0 40px rgba(247,147,26,0.12)',
        'glow-gold':   '0 0 12px rgba(255,215,0,0.4),  0 0 40px rgba(255,215,0,0.12)',
        'glow-blue':   '0 0 12px rgba(0,212,255,0.4),  0 0 40px rgba(0,212,255,0.12)',
        /* Legacy */
        'glow-purple': '0 0 20px rgba(124,58,237,0.3)',
        'card':        '0 4px 24px rgba(0,0,0,0.6)',
        'card-hover':  '0 12px 60px rgba(0,255,136,0.12)',
        'cyber':       '0 0 1px rgba(0,255,136,0.5), inset 0 0 30px rgba(0,255,136,0.03)',
      },

      backdropBlur: { xs: '2px' },
      transitionDuration: { '400': '400ms' },
    },
  },
  plugins: [],
}

export default config
