/**
 * NeerVahak - Permanent Single Theme Controller
 * Permanently locked to Daylight Maritime Instrument light theme (#F6F8FA / #FFFFFF / #0B1F3A)
 * for direct beach and harbor sunlight readability.
 */

import { useEffect } from 'react';

export type ThemeMode = 'day';

export function getSavedTheme(): ThemeMode {
  return 'day';
}

export function applyTheme(_mode: ThemeMode = 'day'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.remove('dark');
  document.documentElement.classList.remove('daylight-harbor');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', '#0369A1');
  }
}

export function useTheme(): {
  theme: ThemeMode;
  isNight: false;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
} {
  useEffect(() => {
    applyTheme('day');
  }, []);

  return {
    theme: 'day',
    isNight: false,
    setTheme: () => applyTheme('day'),
    toggleTheme: () => applyTheme('day'),
  };
}
