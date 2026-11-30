import type { Config } from 'tailwindcss'

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // NeerVahak sunlight-readable color system
        bg: {
          light: '#f8fafc',
          dark: '#0b1020',
        },
        card: {
          light: '#ffffff',
          dark: '#111827',
        },
        primary: {
          light: '#0369a1',
          dark: '#38bdf8',
        },
        success: {
          light: '#059669',
          dark: '#34d399',
        },
        warning: {
          light: '#d97706',
          dark: '#fbbf24',
        },
        danger: {
          light: '#dc2626',
          dark: '#f87171',
        },
        fg: {
          light: '#0f172a',
          dark: '#f1f5f9',
        },
        muted: {
          light: '#475569',
          dark: '#94a3b8',
        },
        border: {
          light: '#e2e8f0',
          dark: '#1f2937',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        'xl': '14px',
        'sm': '8px',
      },
      boxShadow: {
        'card': '0 4px 14px rgba(3, 105, 161, 0.08)',
        'card-hover': '0 8px 28px rgba(3, 105, 161, 0.14)',
      },
    },
  },
  plugins: [],
} satisfies Config

