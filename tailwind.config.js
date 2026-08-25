/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F1F1C',       // near-black green-black, field-notebook ink
        paper: '#F6F3EC',     // unbleached paper
        sentinel: {
          50:  '#EFF6F3',
          100: '#D9EBE2',
          200: '#B2D6C4',
          300: '#82BBA0',
          400: '#4F9A78',
          500: '#2C7A5B',
          600: '#1F6148',
          700: '#194C39',
          800: '#153E2F',
          900: '#0F1F1C',
        },
        signal: {
          50:  '#FFF5EC',
          400: '#E8944C',
          500: '#D97B2E',
          600: '#B2611F',
        },
        alert: '#B3432E',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
