/**
 * SurfaceCard - Solid high-contrast outdoor-readable card surface.
 * Uses solid #FFFFFF (daylight) / #132236 (night) with crisp borders and
 * WCAG AAA Safe/Caution/Danger semantic banners.
 */

import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SurfaceCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  tone?: 'default' | 'subtle' | 'safe' | 'caution' | 'danger' | 'info';
  interactive?: boolean;
  children?: ReactNode;
}

const PADDING_MAP = {
  none: 'p-0',
  sm: 'p-3 sm:p-4',
  md: 'p-3.5 sm:p-5',
  lg: 'p-4 sm:p-6',
};

const TONE_MAP = {
  default: 'apple-glass-card',
  subtle: 'apple-glass-card-subtle',
  safe: 'rounded-2xl border-2 surface-safe',
  caution: 'rounded-2xl border-2 surface-caution',
  danger: 'rounded-2xl border-2 surface-danger',
  info: 'apple-glass-card-info',
};

export function SurfaceCard({
  title,
  subtitle,
  icon,
  actions,
  padding = 'md',
  tone = 'default',
  interactive = false,
  className,
  children,
  onClick,
  ...rest
}: SurfaceCardProps): ReactNode {
  const hasHeader = Boolean(title || subtitle || icon || actions);
  const clickableProps = interactive || onClick
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick,
        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
          }
        },
      }
    : {};

  return (
    <div
      className={cn(
        'transition-all duration-150',
        TONE_MAP[tone],
        PADDING_MAP[padding],
        (interactive || onClick) &&
          'cursor-pointer hover:border-[#075985] dark:hover:border-[#7DD3FC] hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#075985] dark:focus-visible:ring-[#7DD3FC]',
        className
      )}
      {...clickableProps}
      {...rest}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3 border-b border-sky-200/15 [.daylight-harbor_&]:border-slate-900/10">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <div className="min-w-0">
              {title && (
                <h2 className="text-base sm:text-lg font-bold m-0 leading-snug text-current">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm m-0 mt-0.5 text-[var(--muted)]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
