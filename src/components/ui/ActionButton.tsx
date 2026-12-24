/**
 * ActionButton - High-contrast outdoor-readable maritime control button.
 * Solid surfaces, min 44px touch targets (56px lg), WCAG AAA primary/semantic
 * colors, crisp 3px focus rings, and optional haptic tap feedback.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { triggerHaptic } from '../../utils/accessibility';
import { cn } from '../../utils/cn';

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'safe' | 'caution' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_MAP = {
  primary:
    'bg-[#075985] text-white border border-[#0C4A6E] hover:bg-[#0C4A6E] active:bg-[#082F49] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] dark:border-[#7DD3FC] shadow-sm',
  secondary:
    'apple-glass-btn-surface',
  outline:
    'bg-[#FFFFFF] text-[#0F172A] border-[1.5px] border-[#94A3B8] hover:bg-[#F1F5F9] hover:border-[#075985] active:bg-[#E2E8F0] dark:bg-[#132236] dark:text-[#F8FAFC] dark:border-[#3B5575] dark:hover:bg-[#1B2F48] shadow-sm',
  safe:
    'bg-[#15803D] text-white border border-[#14532D] hover:bg-[#166534] active:bg-[#14532D] shadow-sm',
  caution:
    'bg-[#B45309] text-white border border-[#78350F] hover:bg-[#92400E] active:bg-[#78350F] shadow-sm',
  danger:
    'bg-[#B91C1C] text-white border border-[#7F1D1D] hover:bg-[#991B1B] active:bg-[#7F1D1D] shadow-sm',
  ghost:
    'bg-transparent text-[#0F172A] border border-transparent hover:bg-[#E2E8F0] dark:text-[#F8FAFC] dark:hover:bg-[#1B2F48] shadow-none',
};

const SIZE_MAP = {
  sm: 'min-h-[44px] px-4 py-2 text-sm gap-1.5',
  md: 'min-h-[48px] px-4 py-2.5 text-base gap-2',
  lg: 'min-h-[56px] px-6 py-3.5 text-base sm:text-lg gap-2.5',
};

export function ActionButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  children,
  onClick,
  ...rest
}: ActionButtonProps): ReactNode {
  return (
    <button
      type={type}
      onClick={(e) => {
        triggerHaptic('TAP');
        onClick?.(e);
      }}
      className={cn(
        'apple-glass-btn inline-flex items-center justify-center rounded-xl font-bold leading-snug transition-colors duration-150 active:scale-[0.98] cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#075985] focus-visible:ring-offset-2 dark:focus-visible:ring-[#7DD3FC] dark:focus-visible:ring-offset-[#0B1522]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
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
