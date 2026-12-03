/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        white: 'rgb(var(--color-white) / <alpha-value>)',
        background: 'rgb(var(--color-background) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-elevated': 'rgb(var(--color-surface-elevated) / <alpha-value>)',
        border: 'rgb(var(--color-border) / <alpha-value>)',
        'border-on-primary': 'rgb(var(--color-border-on-primary) / <alpha-value>)',
        'border-gold': 'rgba(166, 130, 74, 0.35)',
        primary: '#004225',
        secondary: '#4A0000',
        'text-primary': 'rgb(var(--color-text-primary) / <alpha-value>)',
        'text-muted': 'rgb(var(--color-text-muted) / <alpha-value>)',
        success: 'rgb(var(--color-success) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        error: 'rgb(var(--color-error) / <alpha-value>)',
        gold: {
          DEFAULT: 'rgb(var(--color-gold) / <alpha-value>)',
          light: 'rgb(var(--color-gold-light) / <alpha-value>)',
          cream: 'rgb(var(--color-gold-cream) / <alpha-value>)',
          dark: '#856434',
          glow: 'rgba(166, 130, 74, 0.3)'
        },
        accent: {
          green: 'rgb(var(--color-success) / <alpha-value>)',
          red: 'rgb(var(--color-error) / <alpha-value>)',
          amber: 'rgb(var(--color-warning) / <alpha-value>)',
          blue: '#3b82f6'
        },
        // Тепла кремово-зелена заміна нейтральних gray — брендовий підтінок
        gray: {
          200: 'rgb(var(--color-gray-200) / <alpha-value>)',
          300: 'rgb(var(--color-gray-300) / <alpha-value>)',
          400: 'rgb(var(--color-gray-400) / <alpha-value>)',
          500: 'rgb(var(--color-gray-500) / <alpha-value>)'
        },
        amber: {
          300: 'rgb(var(--color-warning) / <alpha-value>)',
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
