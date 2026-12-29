/**
 * NeerVahak - Resilient React ErrorBoundary
 * Prevents WebGL or route errors from crashing the whole application.
 * Offers one-tap state reset while preserving selected boat and language.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const PRESERVED_KEYS = new Set([
  'neervahak_last_boat',
  'neervahak_language',
  'neervahak_theme',
  'neervahak_daylight_harbor',
  'neervahak_harbor_bearing',
]);

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('NeerVahak ErrorBoundary caught:', error, info);
  }

  private handleSafeReset = (): void => {
    try {
      // Preserve selected boat, language, theme, and saved harbor bearing
      const savedBoat = localStorage.getItem('neervahak_last_boat');
      const savedLang = localStorage.getItem('neervahak_language');
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('neervahak_') && !PRESERVED_KEYS.has(key)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }
      if (savedBoat) localStorage.setItem('neervahak_last_boat', savedBoat);
      if (savedLang) localStorage.setItem('neervahak_language', savedLang);
    } catch {
      // Ignore private browsing storage errors
    }

    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.hash = '#/';
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#020814] [.daylight-harbor_&]:bg-[#EEF6FB] text-[var(--fg)] p-6">
          <div className="max-w-md w-full rounded-3xl border border-sky-200/30 bg-[rgba(6,20,42,0.82)] backdrop-blur-xl [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:border-[#CBD5E1] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/20 border border-red-400/50 flex items-center justify-center text-red-300 [.daylight-harbor_&]:text-[#B91C1C]">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-extrabold m-0">Something went wrong</h2>
            <p className="text-sm text-[var(--muted)] m-0">
              {this.state.errorMessage}
            </p>
            <p className="text-xs text-sky-200/75 [.daylight-harbor_&]:text-[#475569] m-0">
              Your selected boat and language will be preserved.
            </p>
            <button
              type="button"
              onClick={this.handleSafeReset}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] hover:from-[#38BDF8] hover:to-[#0284C7] text-white border border-sky-200/40 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset App Safely</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
