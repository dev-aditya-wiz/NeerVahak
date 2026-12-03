/**
 * NeerVahak - Minimal Hairline Section Divider
 * Clean Apple-style subtle glass divider (replaces noisy decorative waves).
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface WaveDividerProps {
  className?: string;
  color?: 'sky' | 'blue' | 'teal' | 'cyan';
  height?: 'sm' | 'md' | 'lg';
  direction?: 'up' | 'down';
}

export function WaveDivider({ className = '', height = 'sm' }: WaveDividerProps): ReactNode {
  return (
    <div
      className={cn(
        'w-full max-w-6xl mx-auto px-4',
        height === 'lg' ? 'py-6' : height === 'md' ? 'py-4' : 'py-2',
        className
      )}
      aria-hidden="true"
    >
      <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-400/25 dark:via-white/15 to-transparent" />
    </div>
  );
}

export function LiquidWave({ className = '' }: { className?: string; waveCount?: number; amplitude?: number; speed?: number }): ReactNode {
  return <div className={cn('h-px w-full bg-white/10', className)} aria-hidden="true" />;
}
