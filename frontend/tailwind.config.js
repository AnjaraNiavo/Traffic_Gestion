/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Accent unique : vert
        accent: {
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#16A34A',
        },
        ink: {
          DEFAULT: '#000000',
          900: '#050505',
          800: '#0B0B0B',
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        glow: '0 0 60px -12px rgba(74, 222, 128, 0.45)',
        'glow-sm': '0 0 24px -8px rgba(74, 222, 128, 0.55)',
      },
      keyframes: {
        'halo-pulse': {
          '0%, 100%': { opacity: '0.85' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'halo-pulse': 'halo-pulse 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}