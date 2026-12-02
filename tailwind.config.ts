import type { Config } from 'tailwindcss';

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          '"Noto Sans Malayalam"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Bengali"',
          '"Noto Sans Oriya"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        display: [
          '"Plus Jakarta Sans"',
          '"Noto Sans"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'monospace',
        ],
      },
      colors: {
        navy: {
          950: '#040d18',
          900: '#071729',
          800: '#0e243d',
          700: '#1a3654',
        },
        sea: {
          950: '#041e30',
          900: '#08334e',
          800: '#075985',
          700: '#0369a1',
          600: '#0284c7',
          500: '#0ea5e9',
          400: '#22d3ee',
          300: '#67e8f9',
          200: '#bae6fd',
          100: '#e0f2fe',
          50: '#f0f9ff',
        },
        reef: {
          600: '#059669',
          500: '#10b981',
          400: '#34d399',
        },
        harbor: {
          500: '#f59e0b',
          400: '#fbbf24',
        },
        bg: { light: '#eff6fb', dark: '#061322' },
        fg: { light: '#081b2d', dark: '#f1f7fc' },
        muted: { light: '#3f586e', dark: '#9bb4ca', DEFAULT: '#3f586e' },
        card: { light: '#ffffff', dark: '#0b1e33' },
        border: { light: '#cfe2f0', dark: '#1a3654' },
        accent: { light: '#0369a1', dark: '#22d3ee', bg: { light: '#e0f2fe', dark: '#08334e' } },
        primary: { light: '#0284c7', dark: '#38bdf8' },
        success: { DEFAULT: '#10b981', 600: '#059669', 700: '#047857', light: '#059669', dark: '#34d399' },
        warning: { DEFAULT: '#f59e0b', 600: '#d97706', 700: '#b45309', light: '#d97706', dark: '#fbbf24' },
        danger: { DEFAULT: '#ef4444', 600: '#dc2626', 700: '#b91c1c', light: '#dc2626', dark: '#f87171' },
        'success-bg': { light: '#d1fae5', dark: '#064e3b' },
        'warning-bg': { light: '#fef3c7', dark: '#78350f' },
        'danger-bg': { light: '#fee2e2', dark: '#7f1d1d' },
      },
      boxShadow: {
        card: '0 6px 20px rgba(4, 30, 48, 0.09)',
        'card-hover': '0 12px 32px rgba(2, 132, 199, 0.16)',
      },
      borderRadius: {
        '2xl': '18px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
} satisfies Config;
