/**
 * ActionButton - Daylight Maritime Instrument button.
 * Solid #0369A1 primary buttons, clean #FFFFFF outlined secondary buttons,
 * solid Green/Amber/Red verdict buttons. Zero blur, zero neon glow.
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
    'bg-[#0369A1] border border-[#0369A1] text-white shadow-sm hover:bg-[#075985] hover:border-[#075985]',
  secondary:
    'bg-white border border-[#CBD5E1] text-[#0B1F3A] shadow-sm hover:bg-[#F1F5F9] hover:border-[#94A3B8]',
  outline:
    'bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] hover:border-[#94A3B8]',
  safe:
    'bg-[#15803D] border border-[#15803D] text-white shadow-sm hover:bg-[#166534]',
  caution:
    'bg-[#D97706] border border-[#D97706] text-white shadow-sm hover:bg-[#B45309]',
  danger:
    'bg-[#DC2626] border border-[#DC2626] text-white shadow-sm hover:bg-[#B91C1C]',
  ghost:
    'bg-transparent text-[#0B1F3A] border border-transparent hover:bg-[#F1F5F9]',
};

const SIZE_MAP = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm gap-1.5',
  md: 'min-h-[48px] px-4 py-2.5 text-[15px] gap-2',
  lg: 'min-h-[56px] px-6 py-3.5 text-base gap-2.5',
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
        'inline-flex items-center justify-center rounded-xl font-semibold leading-snug transition-colors duration-150 active:scale-[0.99] cursor-pointer select-none',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0369A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F8FA]',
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
