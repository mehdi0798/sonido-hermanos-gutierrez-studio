/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        desert: {
          obsidian: '#0d0907',
          espresso: '#16100c',
          mahogany: '#221711',
          bark: '#312219',
          sand: '#c9b396',
          parchment: '#f4eadc',
          amber: '#e3873f',
          sunset: '#c85a2b',
          gold: '#f2be6b',
          turquoise: '#3aa193',
          sage: '#5d8a75',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
