/**
 * NeerVahak - Visual Boat Balance Indicator (Apple Liquid Glass)
 * Clean real-time roll tilt & waterline clearance display so anyone can immediately
 * understand whether weight is balanced and safe above the waterline.
 */

import { useMemo, type ReactNode } from 'react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';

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
  const { tiltDeg, portKg, stbdKg, freeboardRatio } = useMemo(() => {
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
    const freeRatio = Math.max(0, Math.min(1, (depth - draft) / Math.max(0.2, depth)));

    return { tiltDeg: deg, portKg: port, stbdKg: stbd, freeboardRatio: freeRatio };
  }, [load.items, boat.B, boat.T, boat.depth, physics.displacement, physics.GM, physics.effectiveDraft]);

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

  const sinkPx = Math.round((1 - freeboardRatio) * 22);
  const badgeColors =
    verdict === 'safe'
      ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-100'
      : verdict === 'caution'
      ? 'bg-amber-500/20 border-amber-400/45 text-amber-100'
      : 'bg-red-500/20 border-red-400/45 text-red-100';

  const hullColor = verdict === 'safe' ? '#0ea5e9' : verdict === 'caution' ? '#f59e0b' : '#ef4444';

  return (
    <div className={cn('rounded-2xl liquid-glass p-4 space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn('inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold', badgeColors)}>
          <span className={cn('w-2.5 h-2.5 rounded-full', verdict === 'safe' ? 'bg-emerald-500' : verdict === 'caution' ? 'bg-amber-500' : 'bg-red-500')} />
          <span>{moodLabel}</span>
        </span>
        <span className="text-xs font-semibold text-muted-light dark:text-slate-300">
          {arrowHint}
        </span>
      </div>

      {/* Clean Horizon & Hull Cross-Section */}
      <div className="relative h-36 w-full flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-sky-500/10 to-sky-900/25 border border-black/5 dark:border-white/10">
        <span className="absolute left-3 top-2.5 text-[11px] font-mono font-semibold text-muted-light dark:text-slate-300">
          PORT {portKg}kg
        </span>
        <span className="absolute right-3 top-2.5 text-[11px] font-mono font-semibold text-muted-light dark:text-slate-300">
          STBD {stbdKg}kg
        </span>

        {/* Calm Waterline Horizon */}
        <div className="absolute inset-x-0 bottom-0 h-12 bg-sky-500/20 border-t border-sky-400/45" />

        <svg
          viewBox="0 0 320 130"
          className="w-64 h-32 transition-transform duration-500 ease-out"
          style={{
            transform: `translateY(${sinkPx}px) rotate(${tiltDeg.toFixed(1)}deg)`,
            transformOrigin: '160px 80px',
          }}
          aria-label={`Boat tilt ${tiltDeg.toFixed(0)} degrees`}
        >
          {/* Weight indicators inside hull */}
          {portKg > 0 && (
            <rect x="92" y="64" width="26" height="14" rx="4" fill="#ffffff" fillOpacity="0.4" />
          )}
          {stbdKg > 0 && (
            <rect x="202" y="64" width="26" height="14" rx="4" fill="#ffffff" fillOpacity="0.4" />
          )}
          {/* Main Hull */}
          <path
            d="M64,58 L256,58 L232,98 Q160,112 88,98 Z"
            fill={hullColor}
            fillOpacity="0.92"
            stroke="#e0f2fe"
            strokeWidth="2.5"
          />
          {/* Clean Gunwale Rim */}
          <rect x="60" y="53" width="200" height="6" rx="3" fill="#ffffff" fillOpacity="0.88" />
          {/* Friendly Kid-Clear Boat Expression on Hull */}
          <circle cx="145" cy="75" r="3.5" fill="#ffffff" />
          <circle cx="175" cy="75" r="3.5" fill="#ffffff" />
          {verdict === 'safe' ? (
            <path d="M148,84 Q160,92 172,84" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          ) : verdict === 'caution' ? (
            <line x1="149" y1="86" x2="171" y2="86" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          ) : (
            <path d="M148,90 Q160,82 172,90" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          )}
          {/* Mast / Cabin Hint */}
          <line x1="160" y1="30" x2="160" y2="53" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="160,31 182,39 160,46" fill="#38bdf8" fillOpacity="0.85" />
        </svg>
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-muted-light dark:text-slate-300">
        <span>{t('kidWaterGap', currentLanguage)}</span>
        <span className="font-mono font-bold tabular-nums">{Math.round(freeboardRatio * 100)}%</span>
      </div>
    </div>
  );
}
