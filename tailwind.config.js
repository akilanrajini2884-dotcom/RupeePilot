/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rp: {
          bg: 'var(--rp-bg)',
          elevated: 'var(--rp-bg-elevated)',
          surface: 'var(--rp-surface)',
          alt: 'var(--rp-surface-alt)',
          bubble: 'var(--rp-bubble)',
          input: 'var(--rp-input-bg)',
          border: 'var(--rp-border)',
          borderStrong: 'var(--rp-border-strong)',
          text: 'var(--rp-text)',
          muted: 'var(--rp-muted)',
          subtle: 'var(--rp-subtle)',
          track: 'var(--rp-track)',
          green: 'var(--rp-green)',
          coral: 'var(--rp-coral)',
        },
        pilot: {
          bg: '#05060F',
          bgElevated: '#0B0E1D',
          surface: '#111528',
          surfaceAlt: '#161B33',
          bubble: '#1E2542',
          indigo: '#5264FF',
          indigoStart: '#4B5EFF',
          indigoEnd: '#6B7AFF',
          indigoHover: '#4355EE',
          green: '#4ADE80',
          coral: '#FB7185',
          purple: '#A78BFA',
          yellow: '#FACC15',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: 'var(--rp-shadow)',
        pill: '0 12px 30px -8px rgba(82, 100, 255, 0.45)',
        hero: '0 20px 50px -15px rgba(75, 94, 255, 0.55)',
      },
    },
  },
  plugins: [],
};
