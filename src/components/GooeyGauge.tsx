/**
 * NeerVahak - Apple Liquid Glass Stability Meter
 * Sleek frosted progress bar with specular glass top gloss,
 * crisp traffic-light verdict indicator, and haptic feedback.
 */

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import { triggerHaptic } from '../utils/accessibility';

export interface GooeyGaugeProps {
  value: number;
  max: number;
  min?: number;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  color?: 'danger' | 'warning' | 'safe';
  verdict?: 'safe' | 'caution' | 'danger';
  animated?: boolean;
  tiltDeg?: number;
  label?: string;
  hapticOnVerdictChange?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: { container: 'py-2.5 px-3.5 gap-3', bar: 'h-4', text: 'text-xs' },
  md: { container: 'py-3 px-4 gap-4', bar: 'h-5', text: 'text-sm' },
  lg: { container: 'py-3.5 px-5 gap-4', bar: 'h-6', text: 'text-base' },
};

const COLORS = {
  danger: {
    fill: 'bg-gradient-to-r from-red-600 to-rose-500',
    text: 'text-red-700 dark:text-red-300',
    badge: 'bg-red-500/15 text-red-700 dark:text-red-200 border border-red-400/35',
    label: 'Tippy',
  },
  warning: {
    fill: 'bg-gradient-to-r from-amber-500 to-orange-400',
    text: 'text-amber-800 dark:text-amber-200',
    badge: 'bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-400/40',
    label: 'Careful',
  },
  safe: {
    fill: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-400/35',
    label: 'Safe',
  },
};

export function GooeyGauge({
  value,
  max,
  min = 0,
  size = 'md',
  showValue = true,
  color,
  verdict,
  label,
  hapticOnVerdictChange = false,
  className = '',
}: GooeyGaugeProps): ReactNode {
  const span = Math.max(0.0001, max - min);
  const clampedValue = Math.min(Math.max(value, min), max);
  const percentage = Math.min(100, Math.max(0, ((clampedValue - min) / span) * 100));

  const resolvedColor: 'danger' | 'warning' | 'safe' = (() => {
    if (color) return color;
    if (verdict === 'danger') return 'danger';
    if (verdict === 'caution') return 'warning';
    if (verdict === 'safe') return 'safe';
    if (percentage < 33) return 'danger';
    if (percentage < 66) return 'warning';
    return 'safe';
  })();

  const prevModeRef = useRef(resolvedColor);
  useEffect(() => {
    if (!hapticOnVerdictChange) return;
    if (prevModeRef.current !== resolvedColor) {
      prevModeRef.current = resolvedColor;
      triggerHaptic(
        resolvedColor === 'danger'
          ? 'DANGER'
          : resolvedColor === 'warning'
          ? 'WARNING'
          : 'SUCCESS'
      );
    }
  }, [resolvedColor, hapticOnVerdictChange]);

  const palette = COLORS[resolvedColor];
  const sizeCfg = SIZE_CONFIG[size];

  return (
    <div
      className={cn(
        'w-full flex items-center rounded-2xl liquid-glass',
        sizeCfg.container,
        className
      )}
      role="meter"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(2))}
      aria-label={label || `Stability gauge ${value.toFixed(2)} meters`}
    >
      {/* Clean Frosted Track */}
      <div
        className={cn(
          'relative flex-1 rounded-full overflow-hidden bg-slate-900/10 dark:bg-white/10 border border-black/5 dark:border-white/15',
          sizeCfg.bar
        )}
      >
        <div
          className={cn(
            'relative h-full rounded-full transition-all duration-500 ease-out shadow-sm',
            palette.fill
          )}
          style={{ width: `${Math.max(percentage, 6)}%` }}
        >
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-full" />
        </div>
      </div>

      {showValue && (
        <div className="shrink-0 flex items-center gap-2">
          <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-bold', palette.badge)}>
            {palette.label} • {percentage.toFixed(0)}%
          </span>
          <span className="text-xs font-mono font-semibold text-muted-light dark:text-slate-300 tabular-nums hidden sm:inline">
            GM {value.toFixed(2)}m
          </span>
        </div>
      )}
    </div>
  );
}
