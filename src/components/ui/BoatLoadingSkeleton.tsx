/**
 * BoatLoadingSkeleton - Lightweight 2D SVG boat silhouette placeholder
 * shown while Three.js 3D view or boat images load (works 100% offline).
 */

import type { ReactNode } from 'react';
import { t } from '../../i18n/translations';
import { cn } from '../../utils/cn';

export interface BoatLoadingSkeletonProps {
  currentLanguage?: string;
  label?: string;
  dark?: boolean;
  className?: string;
}

export function BoatSilhouetteSVG({
  className = 'w-28 h-16',
}: {
  className?: string;
}): ReactNode {
  return (
    <svg
      viewBox="0 0 160 80"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Simple traditional Indian fishing hull silhouette */}
      <path
        d="M16 44 L144 40 L128 60 Q80 68 32 60 Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
      {/* Elevated prow */}
      <path d="M138 40 L150 26 L144 43 Z" fill="currentColor" fillOpacity="0.88" />
      {/* Mast / sail cue */}
      <rect x="77" y="16" width="5" height="26" rx="2" fill="currentColor" fillOpacity="0.72" />
      <path d="M82 18 L112 34 L82 36 Z" fill="currentColor" fillOpacity="0.45" />
      {/* Waterline */}
      <path
        d="M8 66 Q26 60 44 66 T80 66 T116 66 T152 66"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

export function BoatLoadingSkeleton({
  currentLanguage = 'en',
  label,
  dark = false,
  className,
}: BoatLoadingSkeletonProps): ReactNode {
  const message = label || t('loadingVessel', currentLanguage);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className={cn(
        'flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border select-none',
        dark
          ? 'bg-[#0B1522] border-[#263B54] text-[#7DD3FC]'
          : 'bg-[#F1F5F9] dark:bg-[#0F1C2E] border-[#CBD5E1] dark:border-[#263B54] text-[#075985] dark:text-[#7DD3FC]',
        className
      )}
    >
      <div className="nv-boat-bob">
        <BoatSilhouetteSVG className="w-28 h-14 sm:w-32 sm:h-16" />
      </div>
      <span className="text-sm sm:text-base font-bold tracking-tight">
        {message}
      </span>
    </div>
  );
}
