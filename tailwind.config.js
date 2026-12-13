/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#08090D',
        obsidian: '#11131A',
        surface: '#171A24',
        elevated: '#1E2230',
        gold: {
          DEFAULT: '#F5C451',
          light: '#FFD97D',
          dark: '#D4A024',
        },
        electric: {
          DEFAULT: '#38BDF8',
          glow: '#60A5FA',
          deep: '#1D4ED8',
        },
        muted: '#9CA3AF',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        cinematic: '0 24px 64px -16px rgba(0, 0, 0, 0.85)',
        goldGlow: '0 0 30px -6px rgba(245, 196, 81, 0.35)',
        blueGlow: '0 0 30px -6px rgba(56, 189, 248, 0.28)',
      },
      backgroundImage: {
        'radial-cinema':
          'radial-gradient(ellipse at 50% 0%, rgba(56, 189, 248, 0.08) 0%, rgba(245, 196, 81, 0.04) 35%, rgba(8, 9, 13, 0) 70%)',
      },
    },
  },
  plugins: [],
};
