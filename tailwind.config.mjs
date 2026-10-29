/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#090909',
        surface: '#121212',
        'surface-elevated': '#171717',
        border: 'rgba(255, 255, 255, 0.1)',
        'border-gold': 'rgba(166, 130, 74, 0.35)',
        gold: {
          DEFAULT: '#a6824a',
          light: '#c5a065',
          dark: '#856434',
          glow: 'rgba(166, 130, 74, 0.3)'
        },
        accent: {
          green: '#22c55e',
          red: '#ef4444',
          amber: '#f59e0b',
          blue: '#3b82f6'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      borderRadius: {
        pill: '9999px'
      },
      boxShadow: {
        gold: '0 0 20px rgba(166, 130, 74, 0.25)',
        'gold-sm': '0 0 10px rgba(166, 130, 74, 0.2)'
      }
    }
  },
  plugins: []
};
