/**
 * StabilityGauge - Calibrated marine stability bar/dial gauge.
 * Daylight Maritime Instrument styling with crisp Red / Amber / Green zones,
 * tabular-nums GM and Roll Period readouts, and high-contrast verdict status.
 */

import type { ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, OctagonX } from 'lucide-react';
import type { PhysicsResult } from '../../engine/types';
import { t } from '../../i18n/translations';
import { cn } from '../../utils/cn';

type StabilityVerdict = PhysicsResult['verdict'];

export interface StabilityGaugeProps {
  gm: number;
  rollPeriod?: number;
  max?: number;
  cautionThreshold?: number;
  safeThreshold?: number;
  verdict: StabilityVerdict;
  verdictLabel?: string;
  currentLanguage?: string;
  compact?: boolean;
  className?: string;
}

export function getVerdictSymbol(verdict: StabilityVerdict): string {
  if (verdict === 'safe') return '✓';
  if (verdict === 'caution') return '⚠';
  return '✕';
}

export function VerdictIcon({
  verdict,
  className = 'w-5 h-5',
}: {
  verdict: StabilityVerdict;
  className?: string;
}): ReactNode {
  if (verdict === 'safe') return <CheckCircle2 className={className} aria-hidden="true" />;
  if (verdict === 'caution') return <AlertTriangle className={className} aria-hidden="true" />;
  return <OctagonX className={className} aria-hidden="true" />;
}

export function StabilityGauge({
  gm,
  rollPeriod,
  max,
  cautionThreshold = 0.2,
  safeThreshold = 0.45,
  verdict,
  verdictLabel,
  currentLanguage = 'en',
  compact = false,
  className,
}: StabilityGaugeProps): ReactNode {
  const scaleMax = Math.max(max ?? safeThreshold * 1.5, safeThreshold * 1.25, gm * 1.1, 0.6);
  const clampedGm = Math.max(0, Math.min(scaleMax, gm));

  const dangerPct = Math.max(8, Math.min(80, (cautionThreshold / scaleMax) * 100));
  const safeStartPct = Math.max(dangerPct + 8, Math.min(90, (safeThreshold / scaleMax) * 100));
  const cautionPct = Math.max(0, safeStartPct - dangerPct);
  const safePct = Math.max(0, 100 - safeStartPct);
  const markerPct = Math.max(1.5, Math.min(98.5, (clampedGm / scaleMax) * 100));

  const symbol = getVerdictSymbol(verdict);
  const label =
    verdictLabel ||
    (verdict === 'safe' ? 'SAFE' : verdict === 'caution' ? 'CAUTION' : 'DANGER');

  const statusTone =
    verdict === 'safe'
      ? 'bg-[#DCFCE7] border-[#15803D] text-[#14532D]'
      : verdict === 'caution'
      ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
      : 'bg-[#FEE2E2] border-[#DC2626] text-[#7F1D1D]';

  const rollDisplay =
    rollPeriod === undefined
      ? '—'
      : Number.isFinite(rollPeriod)
      ? `${rollPeriod.toFixed(2)} s`
      : '∞';

  return (
    <div
      role="meter"
      aria-label="Metacentric Height GM Stability Gauge"
      aria-valuemin={0}
      aria-valuemax={Number(scaleMax.toFixed(2))}
      aria-valuenow={Number(clampedGm.toFixed(2))}
      aria-valuetext={`GM ${gm.toFixed(2)} meters, ${label}`}
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-2xl shadow-sm',
        compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3',
        className
      )}
    >
      {/* Top numeric instrument readout */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-4">
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
              GM
            </div>
            <div
              className={cn(
                'font-bold tabular-nums text-[#0B1F3A] leading-tight',
                compact ? 'text-xl' : 'text-2xl'
              )}
            >
              {gm.toFixed(2)} <span className="text-sm font-semibold text-[#475569]">m</span>
            </div>
          </div>

          {rollPeriod !== undefined && (
            <div className="pl-4 border-l border-[#E2E8F0]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
                {t('rollPeriodLabel', currentLanguage)}
              </div>
              <div
                className={cn(
                  'font-bold tabular-nums text-[#0B1F3A] leading-tight',
                  compact ? 'text-xl' : 'text-2xl'
                )}
              >
                {rollDisplay}
              </div>
            </div>
          )}
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-xs font-bold uppercase tracking-wide',
            statusTone
          )}
        >
          <VerdictIcon verdict={verdict} className="w-4 h-4 shrink-0" />
          <span aria-hidden="true">{symbol}</span>
          <span>{label}</span>
        </span>
      </div>

      {/* Calibrated horizontal zone bar */}
      <div className="space-y-1.5">
        <div className="relative h-6 flex items-center">
          <div className="w-full h-4 rounded-md overflow-hidden flex border border-[#CBD5E1]">
            <div
              className="h-full bg-[#DC2626]"
              style={{ width: `${dangerPct}%` }}
              title={`${t('danger', currentLanguage)}: ≤ ${cautionThreshold.toFixed(2)} m`}
            />
            <div
              className="h-full bg-[#D97706] border-x border-white"
              style={{ width: `${cautionPct}%` }}
              title={`${t('caution', currentLanguage)}: ${cautionThreshold.toFixed(2)} – ${safeThreshold.toFixed(2)} m`}
            />
            <div
              className="h-full bg-[#15803D]"
              style={{ width: `${safePct}%` }}
              title={`${t('safe', currentLanguage)}: > ${safeThreshold.toFixed(2)} m`}
            />
          </div>

          {/* Solid needle indicator */}
          <div
            className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
            style={{ left: `${markerPct}%` }}
          >
            <div className="w-1.5 h-6 rounded-sm bg-[#0B1F3A] border border-white shadow-sm" />
          </div>
        </div>

        {/* Calibrated ticks */}
        <div className="relative flex justify-between text-[11px] font-medium tabular-nums text-[#475569]">
          <span>0.00</span>
          <span
            className="hidden sm:inline font-semibold text-[#7F1D1D]"
            style={{ position: 'absolute', left: `${dangerPct}%`, transform: 'translateX(-50%)' }}
          >
            {cautionThreshold.toFixed(2)}
          </span>
          <span
            className="hidden sm:inline font-semibold text-[#14532D]"
            style={{ position: 'absolute', left: `${safeStartPct}%`, transform: 'translateX(-50%)' }}
          >
            {safeThreshold.toFixed(2)}
          </span>
          <span>{scaleMax.toFixed(2)} m</span>
        </div>

        {/* Explicit colorblind-safe legend labels */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs font-semibold">
          <span className="inline-flex items-center gap-1 text-[#7F1D1D]">
            <OctagonX className="w-3.5 h-3.5" aria-hidden="true" /> ✕ {t('danger', currentLanguage)} (&le; {cautionThreshold.toFixed(2)}m)
          </span>
          <span className="inline-flex items-center gap-1 text-[#78350F]">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> ⚠ {t('caution', currentLanguage)}
          </span>
          <span className="inline-flex items-center gap-1 text-[#14532D]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> ✓ {t('safe', currentLanguage)} (&gt; {safeThreshold.toFixed(2)}m)
          </span>
        </div>
      </div>
    </div>
  );
}
