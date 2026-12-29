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
    'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] text-white border border-sky-200/45 hover:from-[#38BDF8] hover:to-[#0284C7] shadow-[0_0_24px_-6px_rgba(56,189,248,0.5)]',
  secondary:
    'apple-glass-btn-surface',
  outline:
    'bg-white/95 text-[#0B1B2B] border border-slate-300 hover:bg-sky-50 hover:border-[#0284C7] dark:bg-[rgba(6,20,42,0.58)] dark:text-[#F0F9FF] dark:border-sky-200/35 dark:backdrop-blur-md dark:hover:border-sky-300/70 dark:hover:bg-[rgba(10,34,68,0.72)] shadow-sm',
  safe:
    'bg-[#15803D] text-white border border-emerald-300/50 hover:bg-[#166534] active:bg-[#14532D] shadow-[0_0_20px_-6px_rgba(34,197,94,0.45)]',
  caution:
    'bg-[#B45309] text-white border border-amber-300/50 hover:bg-[#92400E] active:bg-[#78350F] shadow-[0_0_20px_-6px_rgba(245,158,11,0.45)]',
  danger:
    'bg-[#B91C1C] text-white border border-red-300/50 hover:bg-[#991B1B] active:bg-[#7F1D1D] shadow-[0_0_22px_-6px_rgba(239,68,68,0.5)]',
  ghost:
    'bg-transparent text-[var(--fg)] border border-transparent hover:bg-sky-400/12 shadow-none',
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
