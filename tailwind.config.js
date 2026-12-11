/** @type {import('tailwindcss').Config} */
// Moved from the inline CDN config in index.html so styles are built and purged at build time.
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './App.tsx',
    './index.tsx',
    './{agents,components,core,hooks,registry,services,src}/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
        display: ['"Outfit"', 'sans-serif'],
        serif: ['"Playfair Display"', 'serif'],
      },
      colors: {
        keza: {
          primary: {
            50: '#F0F5FF', 100: '#E0EAFF', 200: '#C2D6FF', 300: '#94B8FF', 400: '#5C91FC',
            500: '#2E67F6', 600: '#1A4ED8', 700: '#173DB6', 800: '#183391', 900: '#172C73', 950: '#101B45',
          },
          secondary: { 50: '#ECFDF5', 100: '#D1FAE5', 500: '#10B981', 600: '#059669', 900: '#064E3B' },
          accent: { gold: '#FACC15', sand: '#FFFDF5' },
          neutral: {
            50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 300: '#CBD5E1', 400: '#94A3B8',
            500: '#64748B', 600: '#475569', 700: '#334155', 800: '#1F1F23', 900: '#151518', 950: '#0E0E10',
          },
          dark: { bg: '#121214', surface: '#1A1A1D', surfaceHighlight: '#242428', border: 'rgba(255, 255, 255, 0.08)' },
        },
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
        glow: '0 0 20px rgba(46, 103, 246, 0.4)',
        textbook: '0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
};
