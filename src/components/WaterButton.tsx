/**
 * NeerVahak - Apple Liquid Glass Button with Animated Water-Fill Hover
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { triggerHaptic } from '../utils/accessibility';

export interface WaterButtonProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'outline';
  disabled?: boolean;
  haptic?: boolean;
  type?: 'button' | 'submit' | 'reset';
  'aria-label'?: string;
}

const SIZE_CONFIG = {
  sm: 'min-h-[48px] min-w-[48px] px-4 py-2 text-sm rounded-2xl',
  md: 'min-h-[56px] min-w-[56px] px-5 py-2.5 text-base rounded-2xl',
  lg: 'min-h-[64px] min-w-[64px] px-7 py-3.5 text-base font-bold rounded-full',
};

const VARIANT_CONFIG = {
  primary:
    'bg-sky-500 text-white border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_10px_26px_-6px_rgba(2,132,199,0.55)]',
  secondary:
    'bg-white/12 hover:bg-white/20 text-white border border-white/22 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  outline:
    'bg-sky-500/12 hover:bg-sky-500/20 text-sky-100 border border-sky-300/35 backdrop-blur-xl',
  success:
    'bg-emerald-600 text-white border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-6px_rgba(5,150,105,0.48)]',
  danger:
    'bg-red-600 text-white border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-6px_rgba(220,38,38,0.48)]',
  warning:
    'bg-amber-500 text-slate-950 font-bold border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
};

const FILL_COLOR = {
  primary: 'rgba(125, 211, 252, 0.38)',
  secondary: 'rgba(56, 189, 248, 0.30)',
  outline: 'rgba(56, 189, 248, 0.32)',
  success: 'rgba(110, 231, 183, 0.32)',
  danger: 'rgba(252, 165, 165, 0.30)',
  warning: 'rgba(254, 240, 138, 0.42)',
};

export function WaterButton({
  children,
  onClick,
  className = '',
  size = 'md',
  variant = 'primary',
  disabled = false,
  haptic = false,
  type = 'button',
  'aria-label': ariaLabel,
}: WaterButtonProps): ReactNode {
  const fillTint = FILL_COLOR[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={() => {
        if (disabled) return;
        if (haptic) triggerHaptic('SUCCESS');
        onClick?.();
      }}
      className={cn(
        'group relative overflow-hidden font-semibold tracking-tight select-none water-fill-surface',
        'inline-flex items-center justify-center gap-2',
        'transition-all duration-200 ease-out active:scale-[0.97]',
        'focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2',
        SIZE_CONFIG[size],
        VARIANT_CONFIG[variant],
        disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
        className
      )}
    >
      {/* Smooth Water-Fill Hover Rise */}
      <span
        className="water-fill-layer"
        style={{ background: `linear-gradient(to top, ${fillTint}, transparent)` }}
        aria-hidden="true"
      />

      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}
