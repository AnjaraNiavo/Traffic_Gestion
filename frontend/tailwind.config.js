/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: 'var(--app-bg)', 900: 'var(--app-bg)', 800: 'var(--surface)', 700: 'var(--surface-raised)' },
        border: { DEFAULT: 'var(--border)' },
        text: { primary: 'var(--text-primary)', secondary: 'var(--text-secondary)', muted: 'var(--text-muted)' },
        accent: { DEFAULT: 'var(--accent)', hover: 'var(--accent-hover)' },
        trafic: { fluide: 'var(--status-success)', dense: 'var(--status-warning)', congestionne: 'var(--status-error)' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"SFMono-Regular"', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      transitionDuration: {
        fast: '150ms',
        normal: '150ms',
      },
    },
  },
  plugins: [],
}
