/**
 * NeerVahak - Daylight (default) & Night/Dawn theme controller
 * Persists preference to localStorage and syncs html.dark + theme-color meta.
 */

import { useEffect, useState } from 'react';

export type ThemeMode = 'daylight' | 'night';

const THEME_STORAGE_KEY = 'neervahak_theme';
const DAYLIGHT_HARBOR_KEY = 'neervahak_daylight_harbor';

export function getSavedTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'daylight';
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'night' ? 'night' : 'daylight';
  } catch {
    return 'daylight';
  }
}

export function getSavedDaylightHarbor(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(DAYLIGHT_HARBOR_KEY) === 'true';
  } catch {
    return false;
  }
}

export function applyDaylightHarbor(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('daylight-harbor', enabled);
  try {
    localStorage.setItem(DAYLIGHT_HARBOR_KEY, String(enabled));
  } catch {
    // Ignore storage failures in private browsing
  }
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isNight = mode === 'night';
  document.documentElement.classList.toggle('dark', isNight);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isNight ? '#01050D' : '#020814');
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
  daylightHarbor: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  toggleDaylightHarbor: () => void;
} {
  const [theme, setThemeState] = useState<ThemeMode>(() => getSavedTheme());
  const [daylightHarbor, setDaylightHarborState] = useState<boolean>(() => getSavedDaylightHarbor());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyDaylightHarbor(daylightHarbor);
  }, [daylightHarbor]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    applyTheme(mode);
  };

  const toggleTheme = () => {
    setTheme(theme === 'daylight' ? 'night' : 'daylight');
  };

  const toggleDaylightHarbor = () => {
    setDaylightHarborState((prev) => {
      const next = !prev;
      applyDaylightHarbor(next);
      return next;
    });
  };

  return {
    theme,
    isNight: theme === 'night',
    daylightHarbor,
    setTheme,
    toggleTheme,
    toggleDaylightHarbor,
  };
}
