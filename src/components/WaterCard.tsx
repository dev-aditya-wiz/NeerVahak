/**
 * NeerVahak - Apple Liquid Glass Card with Animated Water-Fill Hover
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
  interactive = false,
  onClick,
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
      className={cn(
        'relative group rounded-3xl p-5 sm:p-6 overflow-hidden water-contain water-fill-surface',
        'liquid-glass text-white',
        isClickable &&
          'min-h-[64px] min-w-[64px] cursor-pointer liquid-glass-interactive focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 focus:ring-offset-slate-900',
        className
      )}
    >
      {/* Subtle Water-Fill Hover Tint */}
      <div
        className="water-fill-layer bg-gradient-to-t from-sky-500/22 via-cyan-400/12 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle Apple-style top specular highlight */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-white/15 to-transparent"
        aria-hidden="true"
      />

      {(title || subtitle || icon) && (
        <div className="relative z-10 pb-3 mb-3.5 border-b border-white/15">
          <div className="flex items-start gap-3">
            {icon && (
              <div className="w-10 h-10 rounded-2xl bg-sky-500/25 border border-sky-400/35 flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="flex-1 min-w-0">
              {title && (
                <h3 className="font-bold text-base leading-tight text-white m-0">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-slate-200 mt-0.5 mb-0">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}
