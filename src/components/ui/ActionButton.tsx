/**
 * ActionButton - High-contrast maritime control button.
 * Min 48px height on desktop, 52-56px on touchscreens. Zero ripple/liquid gimmicks.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'safe' | 'caution' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_MAP = {
  primary:
    'bg-[#0369A1] text-white border border-[#0369A1] hover:bg-[#075985] active:bg-[#0C4A6E] dark:bg-[#0369A1] dark:hover:bg-[#0284C7] dark:border-[#38BDF8]/40',
  secondary:
    'bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] hover:bg-[#E2E8F0] active:bg-[#CBD5E1] dark:bg-[#1B2F48] dark:text-[#F8FAFC] dark:border-[#263B54] dark:hover:bg-[#243E5C]',
  outline:
    'bg-[#FFFFFF] text-[#0F172A] border border-[#94A3B8] hover:bg-[#F1F5F9] active:bg-[#E2E8F0] dark:bg-transparent dark:text-[#F8FAFC] dark:border-[#3B5575] dark:hover:bg-[#1B2F48]',
  safe:
    'bg-[#15803D] text-white border border-[#15803D] hover:bg-[#166534] active:bg-[#14532D]',
  caution:
    'bg-[#B45309] text-white border border-[#B45309] hover:bg-[#92400E] active:bg-[#78350F]',
  danger:
    'bg-[#B91C1C] text-white border border-[#B91C1C] hover:bg-[#991B1B] active:bg-[#7F1D1D]',
  ghost:
    'bg-transparent text-[#0F172A] border border-transparent hover:bg-[#F1F5F9] dark:text-[#F8FAFC] dark:hover:bg-[#1B2F48]',
};

const SIZE_MAP = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm gap-1.5',
  md: 'min-h-[52px] md:min-h-[48px] px-4 py-2.5 text-sm sm:text-base gap-2',
  lg: 'min-h-[56px] px-6 py-3 text-base sm:text-lg gap-2.5',
};

export function ActionButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  children,
  ...rest
}: ActionButtonProps): ReactNode {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-bold leading-none transition-colors duration-150 cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] focus-visible:ring-offset-2 dark:focus-visible:ring-[#7DD3FC] dark:focus-visible:ring-offset-[#0B1522]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_MAP[variant],
        SIZE_MAP[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
