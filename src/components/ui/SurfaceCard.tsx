/**
 * SurfaceCard - Solid, crisp maritime surface card with 1px border.
 * High-contrast in Daylight (outdoor sunlight) and Night/Dawn modes.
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
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

const TONE_MAP = {
  default: 'bg-[#FFFFFF] dark:bg-[#132236] border-[#CBD5E1] dark:border-[#263B54] text-[#0F172A] dark:text-[#F8FAFC]',
  subtle: 'bg-[#F1F5F9] dark:bg-[#0F1C2E] border-[#CBD5E1] dark:border-[#263B54] text-[#0F172A] dark:text-[#F8FAFC]',
  safe: 'bg-[#DCFCE7] dark:bg-[#0B331E] border-[#15803D] dark:border-[#22C55E] text-[#14532D] dark:text-[#BBF7D0]',
  caution: 'bg-[#FEF3C7] dark:bg-[#3A2308] border-[#B45309] dark:border-[#F59E0B] text-[#78350F] dark:text-[#FDE68A]',
  danger: 'bg-[#FEE2E2] dark:bg-[#3F1215] border-[#B91C1C] dark:border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA]',
  info: 'bg-[#E0F2FE] dark:bg-[#0C2D48] border-[#0369A1] dark:border-[#38BDF8] text-[#0C4A6E] dark:text-[#E0F2FE]',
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
        'rounded-xl border transition-colors duration-150',
        TONE_MAP[tone],
        PADDING_MAP[padding],
        (interactive || onClick) &&
          'cursor-pointer hover:border-[#0369A1] dark:hover:border-[#7DD3FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] dark:focus-visible:ring-[#7DD3FC]',
        className
      )}
      {...clickableProps}
      {...rest}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3 border-b border-[#CBD5E1]/80 dark:border-[#263B54]">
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
