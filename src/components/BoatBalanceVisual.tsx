/**
 * NeerVahak - BoatBalanceVisual (Clean 2D Marine Trim/Heel Diagram)
 * Solid Daylight/Night instrument card with calibrated heel tilt, port/starboard
 * load readout, and waterline clearance indicator.
 */

import { useMemo, type ReactNode } from 'react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import { VerdictIcon, getVerdictSymbol } from './ui/StabilityGauge';

export interface BoatBalanceVisualProps {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  currentLanguage: string;
  className?: string;
}

export function BoatBalanceVisual({
  boat,
  load,
  physics,
  currentLanguage,
  className = '',
}: BoatBalanceVisualProps): ReactNode {
  const { tiltDeg, portKg, stbdKg, freeboardRatio, freeboardCm } = useMemo(() => {
    let port = 0;
    let stbd = 0;
    let moment = 0;

    for (const item of load.items) {
      if (item.position.y < -0.1) port += item.totalWeight;
      if (item.position.y > 0.1) stbd += item.totalWeight;
      moment += item.totalWeight * item.position.y * (boat.B / 2);
    }

    const dispKg = Math.max(120, physics.displacement * 1000);
    const gmSafe = Math.max(0.08, physics.GM);
    const rawRad = Math.atan(moment / (dispKg * gmSafe));
    const deg = Math.max(-22, Math.min(22, (rawRad * 180) / Math.PI));

    const depth = boat.depth ?? boat.T * 1.5;
    const draft = physics.effectiveDraft ?? boat.T;
    const fbCm = physics.wolfson?.freeboardCm ?? Math.max(0, depth - draft) * 100;
    const freeRatio = Math.max(0, Math.min(1, fbCm / Math.max(20, depth * 100)));

    return { tiltDeg: deg, portKg: port, stbdKg: stbd, freeboardRatio: freeRatio, freeboardCm: fbCm };
  }, [load.items, boat.B, boat.T, boat.depth, physics.displacement, physics.GM, physics.effectiveDraft, physics.wolfson?.freeboardCm]);

  const verdict = physics.verdict;
  const moodLabel =
    verdict === 'safe'
      ? t('kidSafeMood', currentLanguage)
      : verdict === 'caution'
      ? t('kidCautionMood', currentLanguage)
      : t('kidDangerMood', currentLanguage);

  const arrowHint =
    Math.abs(portKg - stbdKg) > 40
      ? portKg > stbdKg
        ? t('kidMoveRight', currentLanguage)
        : t('kidMoveLeft', currentLanguage)
      : verdict === 'danger'
      ? t('kidTakeWeightOff', currentLanguage)
      : t('kidBalanced', currentLanguage);

  // Map freeboardRatio directly onto hull height so SVG waterline intersects only submerged draft
  // Waterline top = 98px (h-11 = 44px from bottom of h-36=144px → y=100px).
  // In SVG viewBox 320×130 (h-32 = 128px, centered at y=8px), gunwale=y53(61px), keel=y105(113px).
  // At 50% freeboard, midline y=79(87px) sits 13px above waterline y=100px -> translateY(+13px).
  const sinkPx = Math.max(-8, Math.min(16, Math.round(24 - freeboardRatio * 34)));
  const badgeColors =
    verdict === 'safe'
      ? 'bg-[#DCFCE7] dark:bg-[#0B331E] border-[#15803D] dark:border-[#22C55E] text-[#14532D] dark:text-[#BBF7D0]'
      : verdict === 'caution'
      ? 'bg-[#FEF3C7] dark:bg-[#3A2308] border-[#B45309] dark:border-[#F59E0B] text-[#78350F] dark:text-[#FDE68A]'
      : 'bg-[#FEE2E2] dark:bg-[#3F1215] border-[#B91C1C] dark:border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA]';

  const hullColor =
    verdict === 'safe' ? '#0369A1' : verdict === 'caution' ? '#B45309' : '#B91C1C';

  return (
    <div
      className={cn(
        'apple-glass-card p-4 space-y-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold',
            badgeColors
          )}
        >
          <VerdictIcon verdict={verdict} className="w-4 h-4 shrink-0" />
          <span aria-hidden="true">{getVerdictSymbol(verdict)}</span>
          <span>{moodLabel}</span>
        </span>
        <span className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
          {arrowHint}
        </span>
      </div>

      {/* Crisp 2D Cross-Section & Waterline */}
      <div className="relative h-36 w-full flex items-center justify-center overflow-hidden rounded-lg bg-[#E0F2FE]/60 dark:bg-[#0B1522] border border-[#CBD5E1] dark:border-[#263B54]">
        <span className="absolute left-3 top-2 text-[11px] font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          PORT {portKg} kg
        </span>
        <span className="absolute right-3 top-2 text-[11px] font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          STBD {stbdKg} kg
        </span>
        <span className="absolute bottom-1.5 left-3 text-[10px] font-mono font-semibold text-[#0C4A6E] dark:text-[#7DD3FC]">
          Heel: {Math.abs(tiltDeg).toFixed(1)}°
        </span>

        {/* Centerline reference */}
        <div
          className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#64748B]/50"
          aria-hidden="true"
        />

        {/* Back Waterline Horizon (behind hull) */}
        <div className="absolute inset-x-0 bottom-0 z-0 h-11 bg-[#0369A1]/20 dark:bg-[#0369A1]/38 border-t-2 border-[#0369A1] dark:border-[#38BDF8]" />

        <svg
          viewBox="0 0 320 130"
          className="relative z-10 w-64 h-32 transition-transform duration-300 ease-out"
          style={{
            transform: `translateY(${sinkPx}px) rotate(${tiltDeg.toFixed(1)}deg)`,
            transformOrigin: '160px 80px',
          }}
          aria-label={`Boat tilt ${tiltDeg.toFixed(0)} degrees`}
        >
          {/* Weight blocks inside hull */}
          {portKg > 0 && (
            <rect x="88" y="62" width="28" height="14" rx="3" fill="#FFFFFF" fillOpacity="0.85" stroke="#0F172A" strokeWidth="1" />
          )}
          {stbdKg > 0 && (
            <rect x="204" y="62" width="28" height="14" rx="3" fill="#FFFFFF" fillOpacity="0.85" stroke="#0F172A" strokeWidth="1" />
          )}
          {/* Main Hull */}
          <path
            d="M64,58 L256,58 L232,98 Q160,112 88,98 Z"
            fill={hullColor}
            stroke="#0F172A"
            strokeWidth="2"
          />
          {/* Gunwale Rim */}
          <rect x="60" y="53" width="200" height="6" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          {/* Mast / Reference Centerline */}
          <line x1="160" y1="28" x2="160" y2="53" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-[#F8FAFC]" />
          <polygon points="160,29 180,37 160,44" fill="#0369A1" stroke="#0F172A" strokeWidth="1" />
        </svg>

        {/* Subtle Foreground Waterline Kiss (only tints submerged draft) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-11 bg-gradient-to-t from-[#0369A1]/26 to-[#38BDF8]/10 border-t border-[#38BDF8]/55"
        />
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
        <span>{t('kidWaterGap', currentLanguage)}</span>
        <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          {Math.round(freeboardCm)} cm ({Math.round(freeboardRatio * 100)}%)
        </span>
      </div>
    </div>
  );
}
