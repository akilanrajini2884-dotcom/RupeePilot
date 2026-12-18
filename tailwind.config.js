/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pilot: {
          bg: '#F4F7FC',
          surface: '#FFFFFF',
          border: '#E5EBF5',
          ink: '#0F172A',
          muted: '#64748B',
          blue: '#0A4BFF',
          blueLight: '#1E60FF',
          blueSoft: '#DBEAFE',
          blueTint: '#EFF6FF',
          green: '#16A34A',
          red: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(15, 23, 42, 0.07)',
        pill: '0 8px 24px -6px rgba(10, 75, 255, 0.16)',
      },
    },
  },
  plugins: [],
};
