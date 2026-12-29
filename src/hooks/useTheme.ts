/**
 * NeerVahak - Theme Controller
 * Two distinct, high-contrast modes:
 * - Abyssal Night ('.dark', default): Midnight sapphire glassmorphism
 * - Daylight Harbor (':root', light): Bright coastal sky-mist outdoor sun readability
 * Persists preference to localStorage and syncs html.dark + theme-color meta.
 */

import { useEffect, useState } from 'react';

export type ThemeMode = 'daylight' | 'night';

const THEME_STORAGE_KEY = 'neervahak_theme';

export function getSavedTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'night';
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'daylight' ? 'daylight' : 'night';
  } catch {
    return 'night';
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isNight = mode === 'night';
  document.documentElement.classList.toggle('dark', isNight);
  // Ensure legacy class is never stuck on the root element
  document.documentElement.classList.remove('daylight-harbor');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isNight ? '#020814' : '#EBF6FD');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage failures in private browsing
  }
}

export function useTheme(): {
  theme: ThemeMode;
  isNight: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
} {
  const [theme, setThemeState] = useState<ThemeMode>(() => getSavedTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    applyTheme(mode);
  };

  const toggleTheme = () => {
    setTheme(theme === 'night' ? 'daylight' : 'night');
  };

  return {
    theme,
    isNight: theme === 'night',
    setTheme,
    toggleTheme,
  };
}
