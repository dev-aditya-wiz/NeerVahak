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
        <div className="min-h-screen flex items-center justify-center bg-[#F6F8FA] text-[#0B1F3A] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#FEE2E2] border border-[#DC2626] flex items-center justify-center text-[#DC2626]">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold m-0 text-[#0B1F3A]">Something went wrong</h2>
            <p className="text-sm text-[#475569] m-0">
              {this.state.errorMessage}
            </p>
            <p className="text-xs text-[#475569] m-0">
              Your selected boat and language will be preserved.
            </p>
            <button
              type="button"
              onClick={this.handleSafeReset}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
