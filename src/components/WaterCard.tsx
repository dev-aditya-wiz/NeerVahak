/**
 * NeerVahak - Water Glass Card Component
 * Liquid glass card with water sheen overlay, refractive edge glow,
 * hover distortion, and 64x64 glove-friendly interactive touch target.
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface WaterCardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  animated?: boolean;
  interactive?: boolean;
  onClick?: () => void;
  hoverIntensity?: number;
  'aria-label'?: string;
}

export function WaterCard({
  children,
  className = '',
  title,
  subtitle,
  icon,
  animated = true,
  interactive = false,
  onClick,
  hoverIntensity = 1,
  'aria-label': ariaLabel,
}: WaterCardProps): ReactNode {
  const isClickable = interactive || Boolean(onClick);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      style={{
        boxShadow: `0 10px 30px rgba(12, 74, 110, ${0.14 * hoverIntensity})`,
      }}
      className={cn(
        'relative group rounded-2xl p-5 sm:p-6 water-contain',
        'water-card text-fg-light dark:text-fg-dark',
        'transition-all duration-300 ease-out',
        animated && 'overflow-hidden',
        isClickable &&
          'min-h-[64px] min-w-[64px] cursor-pointer water-distort focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 focus:ring-offset-slate-900',
        className
      )}
    >
      {/* Water Sheen & Refractive Edge Overlay */}
      {animated && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {/* Top water meniscus sheen */}
          <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/25 via-sky-200/10 to-transparent dark:from-sky-300/15 dark:via-sky-400/5" />

          {/* Sweeping liquid sheen on hover */}
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 liquid-sheen" />

          {/* Animated refractive rim */}
          <div className="absolute -inset-px rounded-2xl border border-transparent bg-gradient-to-r from-cyan-400/30 via-sky-400/40 to-blue-400/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 [mask-composite:exclude]" />

          {/* Subtle bottom depth glow */}
          <div className="absolute bottom-0 left-0 w-full h-1/4 bg-gradient-to-t from-sky-500/10 via-transparent to-transparent" />

          {/* Micro-droplets */}
          <WaterDroplet style={{ top: '12%', left: '14%' }} animateDelay={0.3} />
          <WaterDroplet style={{ top: '28%', right: '18%' }} animateDelay={1.1} />
          <WaterDroplet style={{ bottom: '18%', left: '42%' }} animateDelay={1.9} />
        </div>
      )}

      {/* Header */}
      {(title || subtitle || icon) && (
        <div className="relative z-10 pb-3 mb-3 border-b border-sky-500/15 dark:border-white/10">
          <div className="flex items-start gap-3">
            {icon && (
              <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="flex-1 min-w-0">
              {title && (
                <h3 className="font-bold text-base leading-tight text-fg-light dark:text-white m-0">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-muted-light dark:text-slate-300 mt-0.5 mb-0">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

interface WaterDropletProps {
  style: React.CSSProperties;
  animateDelay?: number;
}

function WaterDroplet({ style, animateDelay = 0 }: WaterDropletProps): ReactNode {
  return (
    <div
      className="absolute w-1.5 h-1.5 bg-sky-300/45 rounded-full pointer-events-none"
      style={{
        ...style,
        animation: 'pulse-water 3.2s ease-in-out infinite',
        animationDelay: `${animateDelay}s`,
      }}
    />
  );
}
