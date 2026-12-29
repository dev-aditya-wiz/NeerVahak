/**
 * SurfaceCard - Daylight Maritime Instrument card surface.
 * Crisp #FFFFFF card with 1px solid #E2E8F0 border and subtle flat shadow.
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
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

const TONE_MAP = {
  default: 'bg-white border border-[#E2E8F0] text-[#0B1F3A] rounded-2xl shadow-sm',
  subtle: 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#0B1F3A] rounded-2xl',
  safe: 'rounded-2xl border-2 surface-safe',
  caution: 'rounded-2xl border-2 surface-caution',
  danger: 'rounded-2xl border-2 surface-danger',
  info: 'bg-[#F0F9FF] border border-[#BAE6FD] text-[#0B1F3A] rounded-2xl',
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
        'transition-colors duration-150',
        TONE_MAP[tone],
        PADDING_MAP[padding],
        (interactive || onClick) &&
          'cursor-pointer hover:border-[#0369A1] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0369A1]',
        className
      )}
      {...clickableProps}
      {...rest}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3 border-b border-[#E2E8F0]">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <div className="min-w-0">
              {title && (
                <h2 className="text-base sm:text-lg font-bold m-0 leading-snug text-current">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm m-0 mt-0.5 text-[#475569]">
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
