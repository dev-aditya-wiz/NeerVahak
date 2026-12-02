/**
 * NeerVahak - Water Ripple Button Component
 * Glove-friendly (min 48px+) button with click/touch water ripples,
 * hover wave pulse, and optional haptic tactile feedback.
 */

import type { ReactNode, MouseEvent, TouchEvent, KeyboardEvent } from 'react';
import { useRef, useCallback } from 'react';
import { cn } from '../utils/cn';
import { useRippleEffect } from '../hooks/useWaterAnimation';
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
  sm: 'min-h-[48px] min-w-[48px] px-4 py-2 text-sm',
  md: 'min-h-[56px] min-w-[56px] px-5 py-3 text-base',
  lg: 'min-h-[64px] min-w-[64px] px-7 py-4 text-lg font-bold',
};

const VARIANT_CONFIG = {
  primary:
    'bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white shadow-lg shadow-sky-500/25 hover:shadow-xl hover:shadow-sky-500/35 border border-sky-400/30',
  secondary:
    'bg-white/10 hover:bg-white/20 text-fg-light dark:text-white border border-sky-400/25 dark:border-white/20 backdrop-blur-md',
  outline:
    'bg-transparent hover:bg-sky-500/15 text-sky-700 dark:text-cyan-300 border-2 border-sky-500/50 hover:border-sky-400',
  success:
    'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/30',
  danger:
    'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-500/25 border border-red-400/30',
  warning:
    'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold shadow-lg shadow-amber-500/25 border border-amber-300/40',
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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { ripples, addRipple } = useRippleEffect(650);

  const spawnRippleFromCoords = useCallback(
    (clientX: number, clientY: number) => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      addRipple(clientX - rect.left, clientY - rect.top);
    },
    [addRipple]
  );

  const handleTouchStart = useCallback(
    (e: TouchEvent<HTMLButtonElement>) => {
      if (disabled || e.touches.length === 0) return;
      spawnRippleFromCoords(e.touches[0].clientX, e.touches[0].clientY);
    },
    [disabled, spawnRippleFromCoords]
  );

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.clientX || e.clientY) {
        spawnRippleFromCoords(e.clientX, e.clientY);
      } else if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        addRipple(rect.width / 2, rect.height / 2);
      }
      if (haptic) {
        triggerHaptic('SUCCESS');
      }
      onClick?.();
    },
    [disabled, spawnRippleFromCoords, addRipple, haptic, onClick]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      if (disabled || (e.key !== 'Enter' && e.key !== ' ')) return;
      const button = buttonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      addRipple(rect.width / 2, rect.height / 2);
    },
    [disabled, addRipple]
  );

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onTouchStart={handleTouchStart}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative overflow-hidden rounded-2xl font-bold',
        'inline-flex items-center justify-center gap-2',
        'water-distort select-none',
        'focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2',
        SIZE_CONFIG[size],
        VARIANT_CONFIG[variant],
        disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
        className
      )}
    >
      {/* Interactive Water Ripples */}
      <span className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="absolute rounded-full bg-white/40 pointer-events-none"
            style={{
              left: ripple.x - 24,
              top: ripple.y - 24,
              width: 48,
              height: 48,
              animation: 'ripple-grow 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          />
        ))}
      </span>

      {/* Hover Wave Pulse & Sheen */}
      <span
        className="absolute inset-0 overflow-hidden pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      >
        <span className="absolute inset-0 liquid-sheen" />
      </span>

      {/* Button Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
