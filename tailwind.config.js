/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pilot: {
          bg: '#F8F9FA',
          surface: '#FFFFFF',
          border: '#ECEEF2',
          ink: '#111827',
          muted: '#6B7280',
          red: '#E11D2E',
          redDeep: '#C81E2B',
          roseSoft: '#FEE2E2',
          green: '#22C55E',
          greenMint: '#4ADE80',
          greenText: '#16A34A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 26px -10px rgba(17, 24, 39, 0.06)',
        pill: '0 10px 26px -8px rgba(225, 29, 46, 0.24)',
      },
    },
  },
  plugins: [],
};
