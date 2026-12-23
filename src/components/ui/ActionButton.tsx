/**
 * ActionButton - Apple Liquid Glass maritime control button.
 * Tactile press, subtle top specular highlight, min 52px height on mobile,
 * and unmistakable high-contrast Safe / Caution / Danger variants.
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
    'bg-[#0369A1]/95 text-white border border-white/30 hover:bg-[#075985] active:bg-[#0C4A6E] dark:bg-[#0284C7]/90 dark:hover:bg-[#0369A1] dark:border-[#7DD3FC]/40 shadow-[0_6px_22px_rgba(3,105,161,0.32),inset_0_1px_0_rgba(255,255,255,0.5)]',
  secondary:
    'apple-glass-btn-surface',
  outline:
    'bg-white/55 text-[#0F172A] border border-white/80 hover:bg-white/80 active:bg-white/90 dark:bg-[#0F1E32]/55 dark:text-[#F8FAFC] dark:border-white/25 dark:hover:bg-[#1B2F48]/75 shadow-[0_4px_14px_rgba(3,105,161,0.08),inset_0_1px_0_rgba(255,255,255,0.65)]',
  safe:
    'bg-[#15803D] text-white border border-white/30 hover:bg-[#166534] active:bg-[#14532D] shadow-[0_6px_22px_rgba(21,128,61,0.3),inset_0_1px_0_rgba(255,255,255,0.45)]',
  caution:
    'bg-[#B45309] text-white border border-white/30 hover:bg-[#92400E] active:bg-[#78350F] shadow-[0_6px_22px_rgba(180,83,9,0.3),inset_0_1px_0_rgba(255,255,255,0.45)]',
  danger:
    'bg-[#B91C1C] text-white border border-white/30 hover:bg-[#991B1B] active:bg-[#7F1D1D] shadow-[0_6px_22px_rgba(185,28,28,0.32),inset_0_1px_0_rgba(255,255,255,0.45)]',
  ghost:
    'bg-transparent text-[#0F172A] border border-transparent hover:bg-white/45 dark:text-[#F8FAFC] dark:hover:bg-white/10 shadow-none',
};

const SIZE_MAP = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm gap-1.5',
  md: 'min-h-[52px] md:min-h-[48px] px-4 py-2.5 text-sm sm:text-base gap-2',
  lg: 'min-h-[56px] px-6 py-3.5 text-base sm:text-lg gap-2.5',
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
        'apple-glass-btn inline-flex items-center justify-center rounded-2xl font-bold leading-none transition-all duration-150 active:scale-[0.98] cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] focus-visible:ring-offset-2 dark:focus-visible:ring-[#7DD3FC] dark:focus-visible:ring-offset-[#0B1522]',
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
