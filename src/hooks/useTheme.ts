/**
 * NeerVahak - Permanent Single Theme Controller
 * Permanently locked to Deep Abyssal Ocean Glassmorphism (`.dark`, #020814 -> #04152D).
 * Dual theme switching is disabled to guarantee crisp, uniform contrast everywhere.
 */

import { useEffect } from 'react';

export type ThemeMode = 'night';

export function getSavedTheme(): ThemeMode {
  return 'night';
}

export function applyTheme(_mode: ThemeMode = 'night'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.add('dark');
  document.documentElement.classList.remove('daylight-harbor');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', '#020814');
  }
}

export function useTheme(): {
  theme: ThemeMode;
  isNight: true;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
} {
  useEffect(() => {
    applyTheme('night');
  }, []);

  return {
    theme: 'night',
    isNight: true,
    setTheme: () => applyTheme('night'),
    toggleTheme: () => applyTheme('night'),
  };
}
