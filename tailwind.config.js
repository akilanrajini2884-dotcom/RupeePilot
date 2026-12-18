/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pilot: {
          bg: '#F2F9F1',
          mint: '#E6F3EA',
          cream: '#FBFDF4',
          surface: '#FFFFFF',
          border: '#E8EFE8',
          ink: '#111111',
          muted: '#6B7280',
          yellow: '#FFF475',
          yellowDeep: '#FFEF63',
          green: '#16A34A',
          red: '#DC2626',
          amber: '#D97706',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(17, 24, 39, 0.06)',
        pill: '0 12px 32px -8px rgba(17, 24, 39, 0.12)',
      },
    },
  },
  plugins: [],
};
