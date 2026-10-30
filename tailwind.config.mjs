/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#090909',
        surface: '#111713',
        'surface-elevated': '#18221B',
        border: '#66756A',
        'border-on-primary': '#8B9A8F',
        'border-gold': 'rgba(166, 130, 74, 0.35)',
        primary: '#004225',
        secondary: '#4A0000',
        'text-primary': '#F5F1E8',
        'text-muted': '#B7C0B8',
        success: '#55B889',
        warning: '#F2C66D',
        error: '#FF8084',
        gold: {
          DEFAULT: '#a6824a',
          light: '#c5a065',
          cream: '#E5C98A',
          dark: '#856434',
          glow: 'rgba(166, 130, 74, 0.3)'
        },
        accent: {
          green: '#55B889',
          red: '#FF8084',
          amber: '#F2C66D',
          blue: '#3b82f6'
        },
        // Тепла кремово-зелена заміна нейтральних gray — брендовий підтінок
        gray: {
          200: '#F5F1E8',
          300: '#C9D2CA',
          400: '#B7C0B8',
          500: '#8E9A90'
        },
        amber: {
          300: '#F2C66D',
          400: '#E9B45C'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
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
