/**
 * SurfaceCard - Apple Liquid Glass surface card over the ocean water background.
 * Uses frosted translucent glass for neutral surfaces while keeping Safe/Caution/Danger
 * semantic banners high-contrast and unmistakable in both Daylight and Night modes.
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
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

const TONE_MAP = {
  default: 'apple-glass-card',
  subtle: 'apple-glass-card-subtle',
  safe: 'rounded-3xl border-2 bg-[#DCFCE7]/95 dark:bg-[#0B331E]/95 border-[#15803D] dark:border-[#22C55E] text-[#14532D] dark:text-[#BBF7D0] shadow-[0_10px_30px_rgba(21,128,61,0.18),inset_0_1px_0_rgba(255,255,255,0.6)]',
  caution: 'rounded-3xl border-2 bg-[#FEF3C7]/95 dark:bg-[#3A2308]/95 border-[#B45309] dark:border-[#F59E0B] text-[#78350F] dark:text-[#FDE68A] shadow-[0_10px_30px_rgba(180,83,9,0.18),inset_0_1px_0_rgba(255,255,255,0.6)]',
  danger: 'rounded-3xl border-2 bg-[#FEE2E2]/95 dark:bg-[#3F1215]/95 border-[#B91C1C] dark:border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA] shadow-[0_10px_30px_rgba(185,28,28,0.22),inset_0_1px_0_rgba(255,255,255,0.5)]',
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
          'cursor-pointer hover:border-[#0369A1]/70 dark:hover:border-[#7DD3FC]/70 hover:shadow-[0_12px_36px_rgba(3,105,161,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] dark:focus-visible:ring-[#7DD3FC]',
        className
      )}
      {...clickableProps}
      {...rest}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-900/10 dark:border-white/15">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <div className="min-w-0">
              {title && (
                <h2 className="text-base sm:text-lg font-bold m-0 leading-snug text-current">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm m-0 mt-0.5 text-[#475569] dark:text-[#CBD5E1]">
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
