/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pilot: {
          bg: '#05060F',
          bgElevated: '#0B0E1D',
          surface: '#111528',
          surfaceAlt: '#161B33',
          bubble: '#1E2542',
          glowDark: '#101840',
          glowIndigo: '#1A225A',
          border: 'rgba(255, 255, 255, 0.08)',
          ink: '#FFFFFF',
          muted: '#94A3B8',
          subtle: '#64748B',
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
        soft: '0 14px 36px -14px rgba(0, 0, 0, 0.65), inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
        pill: '0 12px 30px -8px rgba(82, 100, 255, 0.45)',
        hero: '0 20px 50px -15px rgba(75, 94, 255, 0.55)',
      },
    },
  },
  plugins: [],
};
