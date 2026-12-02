/**
 * NeerVahak - Gooey Stability Gauge Component
 * Liquid fill bar with SVG gooey meniscus, traffic-light safety contrast,
 * optional live roll tilt indicator, and haptic verdict feedback.
 */

import { useEffect, useId, useRef, type ReactNode } from 'react';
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
  sm: { container: 'py-2 px-3 gap-3', bar: 'h-8', text: 'text-xs' },
  md: { container: 'py-3 px-4 gap-4', bar: 'h-12', text: 'text-sm' },
  lg: { container: 'py-3.5 px-5 gap-4', bar: 'h-14', text: 'text-base' },
};

const COLORS = {
  danger: {
    track: 'bg-red-950/25 dark:bg-red-950/45 border-red-500/60',
    fill: 'from-red-600 to-rose-500',
    wave: '#ef4444',
    text: 'text-red-700 dark:text-red-300',
    badge: 'bg-red-600 text-white',
    glow: 'water-glow-danger',
  },
  warning: {
    track: 'bg-amber-950/20 dark:bg-amber-950/40 border-amber-500/60',
    fill: 'from-amber-500 to-orange-400',
    wave: '#f59e0b',
    text: 'text-amber-800 dark:text-amber-300',
    badge: 'bg-amber-500 text-slate-950',
    glow: 'water-glow-warning',
  },
  safe: {
    track: 'bg-emerald-950/20 dark:bg-emerald-950/40 border-emerald-500/60',
    fill: 'from-emerald-600 to-teal-400',
    wave: '#10b981',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-600 text-white',
    glow: 'water-glow-safe',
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
  animated = true,
  tiltDeg = 0,
  label,
  hapticOnVerdictChange = false,
  className = '',
}: GooeyGaugeProps): ReactNode {
  const uid = useId().replace(/:/g, '');
  const filterId = `goo-${uid}`;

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
  const safeTilt = Math.max(-18, Math.min(18, tiltDeg));

  return (
    <div
      className={cn(
        'relative w-full flex items-center rounded-2xl border border-sky-400/20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md',
        sizeCfg.container,
        palette.glow,
        className
      )}
      role="meter"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(2))}
      aria-label={label || `Stability gauge ${value.toFixed(2)} meters`}
    >
      {/* Hidden SVG Gooey Filter Definition */}
      <svg className="sr-only" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      {/* Liquid Fill Track */}
      <div
        className={cn(
          'relative flex-1 rounded-full overflow-hidden border-2',
          sizeCfg.bar,
          palette.track
        )}
      >
        {/* Gooey Liquid Fill Layer */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            filter: animated ? `url(#${filterId})` : undefined,
            transform: safeTilt !== 0 ? `skewX(${(-safeTilt * 0.4).toFixed(1)}deg)` : undefined,
          }}
        >
          <div
            className={cn(
              'relative h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out',
              palette.fill,
              animated && 'gooey-fill'
            )}
            style={{ width: `${Math.max(percentage, 6)}%` }}
          >
            {/* Animated wave crest inside liquid */}
            {animated && (
              <svg
                className="absolute -right-3 top-0 h-full w-8 gooey-wave opacity-85"
                viewBox="0 0 40 60"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0,0 Q15,15 8,30 T12,60 L0,60 Z"
                  fill={palette.wave}
                />
              </svg>
            )}

            {/* Rising droplet bubbles */}
            {animated && percentage > 15 && (
              <>
                <span className="absolute top-2 right-3 w-2 h-2 rounded-full bg-white/45 animate-pulse" />
                <span className="absolute bottom-2 right-6 w-1.5 h-1.5 rounded-full bg-white/35 animate-pulse" />
              </>
            )}
          </div>
        </div>

        {/* Surface Liquid Sheen */}
        <div
          className={cn(
            'absolute top-0 left-0 right-0 h-1/3 pointer-events-none rounded-t-full',
            'bg-gradient-to-b from-white/40 via-white/15 to-transparent',
            animated && 'liquid-sheen'
          )}
          style={{
            transform: `scaleX(${Math.max(0.06, percentage / 100)})`,
            transformOrigin: 'left center',
          }}
        />

        {/* Percentage Overlay (High Contrast) */}
        {showValue && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span
              className={cn(
                'font-extrabold drop-shadow-sm px-2 py-0.5 rounded-full bg-white/85 dark:bg-slate-950/75',
                sizeCfg.text,
                palette.text
              )}
            >
              {percentage.toFixed(0)}%
            </span>
          </div>
        )}
      </div>

      {/* GM Value Indicator */}
      {showValue && (
        <div className="shrink-0 text-right min-w-[82px]">
          <div className={cn('font-extrabold leading-tight', sizeCfg.text, palette.text)}>
            GM {value.toFixed(2)}m
          </div>
          <span
            className={cn(
              'inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
              palette.badge
            )}
          >
            {resolvedColor}
          </span>
        </div>
      )}
    </div>
  );
}
