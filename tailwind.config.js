/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
      colors: {
        bg: {
          DEFAULT: '#0a0a0b',
          2: '#111114',
          3: '#18181c',
          4: '#1e1e24',
        },
        border: {
          DEFAULT: 'rgba(255,255,255,0.07)',
          md: 'rgba(255,255,255,0.12)',
          hi: 'rgba(255,255,255,0.22)',
        },
        text: {
          primary: '#f0f0ef',
          secondary: '#9a9a9f',
          tertiary: '#5a5a60',
        },
        accent: {
          DEFAULT: '#7c6af5',
          dim: 'rgba(124,106,245,0.15)',
          border: 'rgba(124,106,245,0.35)',
        },
        teal: {
          DEFAULT: '#1bb884',
          dim: 'rgba(27,184,132,0.12)',
          border: 'rgba(27,184,132,0.3)',
        },
        amber: {
          DEFAULT: '#e8a42a',
          dim: 'rgba(232,164,42,0.12)',
          border: 'rgba(232,164,42,0.3)',
        },
        coral: {
          DEFAULT: '#e05a3a',
          dim: 'rgba(224,90,58,0.12)',
          border: 'rgba(224,90,58,0.3)',
        },
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '20px',
        '2xl': '28px',
      },
      animation: {
        'spin-slow': 'spin 1.2s linear infinite',
        'pulse-slow': 'pulse 1.4s ease-in-out infinite',
        'fade-up': 'fadeUp 0.3s ease forwards',
        'bar-fill': 'barFill 0.9s cubic-bezier(0.4,0,0.2,1) forwards',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        barFill: {
          from: { width: '0%' },
          to: { width: 'var(--fill-width)' },
        },
      },
    },
  },
  plugins: [],
}
