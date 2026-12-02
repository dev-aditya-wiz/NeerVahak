/**
 * NeerVahak - Morphing Button Component
 * Inspired by OpenTyphoon.ai interactive elements
 */

import { useState, type ReactNode } from 'react';
import { cn } from '../utils/cn';

interface MorphButtonProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export function MorphButton({
  children,
  onClick,
  className = '',
  variant = 'primary',
  size = 'md',
  loading = false,
  type = 'button',
}: MorphButtonProps): ReactNode {
  const [isHovered, setIsHovered] = useState(false);

  const baseClasses = `
    relative overflow-hidden
    font-semibold
    transition-all duration-500 ease-out
    whitespace-nowrap
    focus:outline-none focus:ring-2 focus:ring-offset-2
  `;

  const variantClasses = {
    primary: `
      bg-gradient-to-r from-cyan-600 to-blue-600
      text-white
      border-0
      shadow-lg shadow-cyan-500/20
      hover:shadow-xl hover:shadow-cyan-500/30
      hover:from-cyan-500 hover:to-blue-500
      active:scale-98
      after:content-[''] after:absolute after:inset-0 after:bg-gradient-to-r after:from-cyan-400/20 after:to-blue-400/20 after:opacity-0 after:transition-opacity after:duration-500
      group-hover:after:opacity-100
    `,
    secondary: `
      bg-gradient-to-r from-slate-800 to-slate-900
      text-white
      border border-slate-700
      shadow-lg
      hover:from-slate-700 hover:to-slate-800
      hover:border-slate-600
      active:scale-98
    `,
    outline: `
      bg-transparent
      text-cyan-400
      border border-cyan-400/30
      hover:bg-cyan-400/10
      hover:border-cyan-400
      hover:text-cyan-300
      active:scale-98
    `,
    ghost: `
      bg-white/5
      text-white/90
      border border-white/10
      hover:bg-white/10
      hover:border-white/20
      active:scale-98
    `,
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  return (
    <button
      type={type}
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      disabled={loading}
    >
      {/* Ripple effect overlay */}
      <span className="absolute inset-0 overflow-hidden rounded-inherit">
        <span
          className={cn(
            "absolute inset-0 rounded-inherit",
            "bg-white/20 scale-150",
            "transition-scale duration-300",
            isHovered && "scale-0"
          )}
        />
      </span>

      {/* Loading spinner */}
      {loading && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}

      <span className="relative z-10 flex items-center gap-2">
        {children}
      </span>
    </button>
  );
}