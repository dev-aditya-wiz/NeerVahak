/**
 * NeerVahak - Wave Divider Component
 * Decorative multi-layer SVG wave separators with scoped gradient IDs.
 */

import { useId, type ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface WaveDividerProps {
  className?: string;
  color?: 'sky' | 'blue' | 'teal' | 'cyan';
  height?: 'sm' | 'md' | 'lg';
  direction?: 'up' | 'down';
}

const COLOR_STOPS = {
  sky: { start: '#38bdf8', end: '#0284c7' },
  blue: { start: '#60a5fa', end: '#2563eb' },
  teal: { start: '#2dd4bf', end: '#0d9488' },
  cyan: { start: '#22d3ee', end: '#0891b2' },
};

const HEIGHT_CONFIG = {
  sm: 'h-8',
  md: 'h-12',
  lg: 'h-20',
};

export function WaveDivider({
  className = '',
  color = 'sky',
  height = 'md',
  direction = 'down',
}: WaveDividerProps): ReactNode {
  const uid = useId().replace(/:/g, '');
  const gradId = `wave-grad-${uid}`;
  const stops = COLOR_STOPS[color];

  return (
    <div
      className={cn('relative w-full overflow-hidden select-none pointer-events-none', HEIGHT_CONFIG[height], className)}
      aria-hidden="true"
    >
      <svg
        className="w-full h-full block"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={stops.start} stopOpacity="0.32" />
            <stop offset="50%" stopColor={stops.end} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stops.start} stopOpacity="0.32" />
          </linearGradient>
        </defs>

        <path
          d={getWavePath(direction, 0)}
          fill={`url(#${gradId})`}
          className="wave-animation"
        />
        <path
          d={getWavePath(direction, 14)}
          fill={stops.start}
          fillOpacity="0.14"
          className="wave-swing"
        />
      </svg>
    </div>
  );
}

function getWavePath(direction: 'up' | 'down', offset: number): string {
  if (direction === 'down') {
    return `M0,${60 + offset} C180,${10 + offset} 340,${10 + offset} 520,${50 + offset} C700,${90 + offset} 940,${90 + offset} 1200,${45 + offset} L1200,120 L0,120 Z`;
  }
  return `M0,${60 - offset} C180,${110 - offset} 340,${110 - offset} 520,${70 - offset} C700,${30 - offset} 940,${30 - offset} 1200,${75 - offset} L1200,0 L0,0 Z`;
}

/**
 * LiquidWave - Animated multi-layer wave accent for hero & footer sections
 */
export function LiquidWave({
  className = '',
  waveCount = 3,
  amplitude = 26,
}: {
  className?: string;
  waveCount?: number;
  amplitude?: number;
  speed?: number;
}): ReactNode {
  const uid = useId().replace(/:/g, '');

  const buildWavePath = (layerIdx: number): string => {
    const base = 66 + layerIdx * 8;
    const amp = amplitude * Math.max(0.45, 1 - layerIdx * 0.22);
    return `M0,${base} Q300,${base - amp} 600,${base} T1200,${base} L1200,120 L0,120 Z`;
  };

  return (
    <div className={cn('w-full h-24 overflow-hidden pointer-events-none select-none', className)} aria-hidden="true">
      <svg className="w-full h-full block" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`lw-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        {Array.from({ length: Math.min(4, Math.max(1, waveCount)) }).map((_, i) => (
          <path
            key={i}
            d={buildWavePath(i)}
            fill={`url(#lw-${uid})`}
            className={i % 2 === 0 ? 'wave-animation' : 'wave-swing'}
            style={{ animationDelay: `${i * 0.45}s` }}
          />
        ))}
      </svg>
    </div>
  );
}
