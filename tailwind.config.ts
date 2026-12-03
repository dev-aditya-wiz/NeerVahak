import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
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
        editorial: [
          '"Fraunces"',
          '"Noto Sans"',
          'Georgia',
          'serif',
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
        bg: { light: '#041627', dark: '#041627' },
        fg: { light: '#f8fafc', dark: '#f8fafc' },
        muted: { light: '#cbd5e1', dark: '#cbd5e1', DEFAULT: '#cbd5e1' },
        card: { light: '#09243d', dark: '#09243d' },
        border: { light: '#1c4266', dark: '#1c4266' },
        accent: { light: '#38bdf8', dark: '#38bdf8', bg: { light: '#0b3859', dark: '#0b3859' } },
        primary: { light: '#38bdf8', dark: '#38bdf8' },
        success: { DEFAULT: '#10b981', 600: '#059669', 700: '#047857', light: '#34d399', dark: '#34d399' },
        warning: { DEFAULT: '#f59e0b', 600: '#d97706', 700: '#b45309', light: '#fbbf24', dark: '#fbbf24' },
        danger: { DEFAULT: '#ef4444', 600: '#dc2626', 700: '#b91c1c', light: '#f87171', dark: '#f87171' },
        'success-bg': { light: '#064e3b', dark: '#064e3b' },
        'warning-bg': { light: '#78350f', dark: '#78350f' },
        'danger-bg': { light: '#7f1d1d', dark: '#7f1d1d' },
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
