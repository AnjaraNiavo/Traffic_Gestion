/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Fond principal inspiré de Cursor
        ink: {
          DEFAULT: '#101010',
          900: '#0a0a0a',
          800: '#171717',
          700: '#1E1E1E',
        },
        // Bordures
        border: {
          DEFAULT: '#303030',
        },
        // Texte
        text: {
          primary: '#F5F5F5',
          secondary: '#A1A1AA',
        },
        // Accents
        accent: {
          violet: '#8B7CFF',
          blue: '#60A5FA',
          green: '#22C55E',
          orange: '#F59E0B',
          red: '#EF4444',
        },
        // États de trafic
        trafic: {
          fluide: '#22C55E',
          dense: '#F59E0B',
          congestionne: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        'display-xs': ['2rem', { lineHeight: '1.2', fontWeight: '600' }],
        'display-sm': ['3rem', { lineHeight: '1.1', fontWeight: '700' }],
        'display-md': ['4rem', { lineHeight: '1.05', fontWeight: '700' }],
        'display-lg': ['5rem', { lineHeight: '1', fontWeight: '800' }],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.03)',
        'soft-lg': '0 10px 40px -10px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.03)',
        'glow-violet': '0 0 40px -12px rgba(139, 124, 255, 0.35)',
      },
      backdropBlur: {
        xs: '2px',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '300ms',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.5s ease-out forwards',
        'slide-up': 'slide-up 0.5s ease-out forwards',
        'pulse-soft': 'pulse-soft 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
