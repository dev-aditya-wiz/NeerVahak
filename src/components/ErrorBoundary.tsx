/**
 * NeerVahak - Resilient React ErrorBoundary
 * Prevents WebGL or route errors from crashing the whole application.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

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

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1522] text-[#0F172A] dark:text-[#F8FAFC] p-6">
          <div className="max-w-md w-full rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#FFFFFF] dark:bg-[#132236] p-6 text-center space-y-4">
            <h2 className="text-xl font-bold m-0">Something went wrong</h2>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                if (this.props.onReset) {
                  this.props.onReset();
                } else {
                  window.location.hash = '#/';
                  window.location.reload();
                }
              }}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
