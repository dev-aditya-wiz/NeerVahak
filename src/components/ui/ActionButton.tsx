/**
 * ActionButton - Unified Deep Abyssal Ocean Glassmorphism button.
 * Glowing translucent cyan-sapphire primary buttons and frosted ocean-glass
 * secondary pills with min 44px touch targets (56px lg) and crisp focus rings.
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
    'bg-gradient-to-b from-sky-400/80 to-sky-600/85 border border-sky-200/60 text-white shadow-[0_0_28px_rgba(56,189,248,0.45)] backdrop-blur-md hover:from-sky-300/85 hover:to-sky-500/90 hover:shadow-[0_0_34px_rgba(56,189,248,0.62)]',
  secondary:
    'bg-[#071B33]/55 backdrop-blur-md border border-sky-200/30 text-white hover:bg-sky-400/20 hover:border-sky-300/60 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)]',
  outline:
    'bg-[#071B33]/55 backdrop-blur-md border border-sky-200/30 text-white hover:bg-sky-400/20 hover:border-sky-300/60 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)]',
  safe:
    'bg-[#15803D]/90 backdrop-blur-md text-white border border-emerald-300/55 hover:bg-[#166534] shadow-[0_0_22px_-4px_rgba(34,197,94,0.52)]',
  caution:
    'bg-[#B45309]/90 backdrop-blur-md text-white border border-amber-300/55 hover:bg-[#92400E] shadow-[0_0_22px_-4px_rgba(245,158,11,0.52)]',
  danger:
    'bg-[#B91C1C]/90 backdrop-blur-md text-white border border-red-300/55 hover:bg-[#991B1B] shadow-[0_0_24px_-4px_rgba(239,68,68,0.56)]',
  ghost:
    'bg-transparent text-[#F0F9FF] border border-transparent hover:bg-sky-400/15 shadow-none',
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
        'apple-glass-btn inline-flex items-center justify-center rounded-xl font-bold leading-snug transition-all duration-150 active:scale-[0.98] cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#020814]',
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
