/**
 * NeerVahak - Daylight (default) & Night/Dawn theme controller
 * Persists preference to localStorage and syncs html.dark + theme-color meta.
 */

import { useEffect, useState } from 'react';

export type ThemeMode = 'daylight' | 'night';

const THEME_STORAGE_KEY = 'neervahak_theme';

export function getSavedTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'daylight';
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'night' ? 'night' : 'daylight';
  } catch {
    return 'daylight';
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isNight = mode === 'night';
  document.documentElement.classList.toggle('dark', isNight);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isNight ? '#0B1522' : '#F8FAFC');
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
    setTheme(theme === 'daylight' ? 'night' : 'daylight');
  };

  return {
    theme,
    isNight: theme === 'night',
    setTheme,
    toggleTheme,
  };
}
