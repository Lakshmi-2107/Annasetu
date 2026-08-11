/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gov: {
          emerald: '#059669',
          'emerald-dark': '#047857',
          'emerald-light': '#10b981',
          gold: '#f59e0b',
          'gold-dark': '#d97706',
          navy: '#0f172a',
          slate: '#1e293b',
          card: '#1e293b',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'emerald': '0 4px 20px 0 rgba(16, 185, 129, 0.35)',
        'gold': '0 4px 20px 0 rgba(245, 158, 11, 0.35)',
      }
    },
  },
  plugins: [],
}
