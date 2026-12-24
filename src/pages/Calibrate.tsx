/**
 * NeerVahak - Calibration Page
 * 15-second roll period measurement with offline FFT, live rocking preview,
 * clear desktop/no-sensor detection + realistic 50 Hz demo simulation,
 * full 7-language localization, baseline drift tracking, and CSV export.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Download, AlertTriangle, Activity, ArrowLeft, Smartphone, Play, RotateCcw } from 'lucide-react';
import { useRollPeriod } from '../hooks/useRollPeriod';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';
import { estimateGMFromRollPeriod } from '../engine/physics';
import {
  loadBaselineRollPeriod,
  saveBaselineRollPeriod,
  saveCalibration,
  checkRollPeriodDrift,
} from '../utils/storage';
import { SurfaceCard, ActionButton } from '../components';
import { t } from '../i18n/translations';

interface CalibrateProps {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  currentLanguage: string;
  onComplete: (measuredGM: number, confidence: number) => void;
  onCancel: () => void;
}

export function Calibrate({
  boat,
  load: _load,
  physics,
  currentLanguage,
  onComplete,
  onCancel,
}: CalibrateProps): ReactNode {
  const [showCalibration, setShowCalibration] = useState(false);
  const [baselinePeriod, setBaselinePeriod] = useState<number | null>(null);
  const [baselineSaved, setBaselineSaved] = useState(false);

  const rollPeriodResult = useRollPeriod(showCalibration, 15000);
  const boatDisplayName = boat.nameLocal?.[currentLanguage] || boat.name;

  useEffect(() => {
    let mounted = true;
    loadBaselineRollPeriod(boat.id)
      .then((rec) => {
        if (mounted && rec) setBaselinePeriod(rec.baselineRollPeriod);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [boat.id]);

  const calibrationComplete =
    !rollPeriodResult.isMeasuring &&
    rollPeriodResult.period !== null &&
    rollPeriodResult.sessionSamples.length >= 10;

  const calibrationEndedWithoutPeriod =
    showCalibration &&
    !rollPeriodResult.isMeasuring &&
    !calibrationComplete;

  useEffect(() => {
    if (!calibrationComplete || !rollPeriodResult.period) return;
    const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period, boat.B);
    saveCalibration(boat.id, {
      rollPeriod: rollPeriodResult.period,
      confidence: rollPeriodResult.confidence,
      measuredGM,
    }).catch(() => {});

    if (baselinePeriod === null && rollPeriodResult.confidence >= 0.4) {
      saveBaselineRollPeriod(boat.id, rollPeriodResult.period, measuredGM)
        .then(() => setBaselinePeriod(rollPeriodResult.period))
        .catch(() => {});
    }
  }, [
    calibrationComplete,
    rollPeriodResult.period,
    rollPeriodResult.confidence,
    boat.id,
    boat.B,
    baselinePeriod,
  ]);

  const driftStatus = checkRollPeriodDrift(baselinePeriod, rollPeriodResult.period);

  const expectedRollPeriod =
    physics.GM > 0.05
      ? Math.max(1.4, Math.min(6.5, (0.8 * boat.B) / Math.sqrt(physics.GM)))
      : 2.8;

  const handleStartCalibration = async () => {
    setBaselineSaved(false);
    setShowCalibration(true);
    await rollPeriodResult.startCalibration();
  };

  const handleStartSimulation = () => {
    setBaselineSaved(false);
    setShowCalibration(true);
    rollPeriodResult.startSimulatedCalibration(expectedRollPeriod);
  };

  const handleStopCalibration = () => {
    rollPeriodResult.stopCalibration();
  };

  const handleReset = () => {
    rollPeriodResult.stopCalibration();
    setShowCalibration(false);
    setBaselineSaved(false);
  };

  const handleSetBaseline = async () => {
    if (!rollPeriodResult.period) return;
    const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period, boat.B);
    await saveBaselineRollPeriod(boat.id, rollPeriodResult.period, measuredGM);
    setBaselinePeriod(rollPeriodResult.period);
    setBaselineSaved(true);
  };

  const handleExportCSV = () => {
    const csv = rollPeriodResult.exportCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neervahak-roll-${boat.id}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const measuredGM = rollPeriodResult.period
    ? estimateGMFromRollPeriod(rollPeriodResult.period, boat.B)
    : physics.GM;

  const clampedTilt = Math.max(-25, Math.min(25, rollPeriodResult.currentAngle));

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('calTitle', currentLanguage)}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            {t('calVessel', currentLanguage)}: <strong>{boatDisplayName}</strong>
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onCancel}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      {/* Idle start screen */}
      {!showCalibration && !calibrationComplete && (
        <SurfaceCard padding="lg" className="text-center space-y-4">
          <div className="w-14 h-14 rounded-xl bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-center mx-auto">
            <Activity className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('calHeading', currentLanguage)}
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
            {t('calSubtitle', currentLanguage)}
          </p>

          {baselinePeriod && (
            <SurfaceCard tone="info" padding="sm" className="text-left text-xs sm:text-sm">
              <strong>
                {t('calBaselineLabel', currentLanguage)} ({boatDisplayName}):
              </strong>{' '}
              <span className="font-mono font-bold tabular-nums">T₀ = {baselinePeriod.toFixed(2)} s</span>
            </SurfaceCard>
          )}

          <div className="space-y-2.5">
            <ActionButton variant="primary" size="lg" fullWidth onClick={() => void handleStartCalibration()}>
              <Smartphone className="w-5 h-5" />
              <span>{t('calStartSensor', currentLanguage)}</span>
            </ActionButton>

            <ActionButton variant="outline" size="md" fullWidth onClick={handleStartSimulation}>
              <Play className="w-4 h-4" />
              <span>{t('calStartSim', currentLanguage)}</span>
            </ActionButton>
          </div>

          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] m-0">
            {t('calFftNote', currentLanguage)}
          </p>
        </SurfaceCard>
      )}

      {/* Active measuring screen */}
      {showCalibration && rollPeriodResult.isMeasuring && (
        <SurfaceCard padding="lg" className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full animate-pulse ${
                rollPeriodResult.sensorStatus === 'no-sensor'
                  ? 'bg-amber-500'
                  : rollPeriodResult.sensorStatus === 'simulated'
                  ? 'bg-indigo-500'
                  : 'bg-emerald-500'
              }`}
            />
            <h2 className="text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
              {rollPeriodResult.sensorStatus === 'simulated'
                ? t('calSimulating', currentLanguage)
                : t('calMeasuring', currentLanguage)}
            </h2>
          </div>

          {/* Live Tilt Horizon Indicator */}
          <div className="relative mx-auto w-48 h-24 rounded-xl bg-gradient-to-b from-sky-100 to-sky-200 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center">
            <div className="absolute inset-x-0 bottom-0 h-10 bg-sky-500/25 border-t border-sky-400/50" />
            <div
              className="relative z-10 transition-transform duration-75"
              style={{ transform: `rotate(${clampedTilt}deg)` }}
            >
              <svg width="96" height="36" viewBox="0 0 96 36" aria-hidden="true">
                <path
                  d="M8 14 L88 14 L76 30 L20 30 Z"
                  fill="#0369A1"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <line x1="48" y1="2" x2="48" y2="14" stroke="#0F172A" strokeWidth="2.5" />
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            <div className="w-full bg-[#E2E8F0] dark:bg-[#1B2F48] rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-[#0369A1] dark:bg-[#38BDF8] transition-all duration-200"
                style={{ width: `${rollPeriodResult.calibrationProgress * 100}%` }}
              />
            </div>
            <p className="text-base font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] m-0">
              {t('tiltLabel', currentLanguage)}: {rollPeriodResult.currentAngle.toFixed(1)}° •{' '}
              {rollPeriodResult.timeRemaining} {t('calLeftSec', currentLanguage)}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1] m-0">
              FFT: {Math.round(rollPeriodResult.spectralConfidence * 100)}% •{' '}
              {t('calSamples', currentLanguage)}: {rollPeriodResult.sessionSamples.length}
            </p>
          </div>

          {/* Instant desktop/no-sensor guidance */}
          {rollPeriodResult.sensorStatus === 'no-sensor' && (
            <SurfaceCard tone="caution" padding="sm" className="text-left space-y-2.5">
              <div className="flex items-start gap-2 text-xs sm:text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <strong>{t('calNoSensorTitle', currentLanguage)}</strong>{' '}
                  {t('calNoSensorDesc', currentLanguage)}
                </div>
              </div>
              <ActionButton variant="primary" size="sm" fullWidth onClick={handleStartSimulation}>
                <Play className="w-4 h-4" />
                <span>{t('calSwitchToSim', currentLanguage)}</span>
              </ActionButton>
            </SurfaceCard>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <ActionButton variant="caution" size="md" fullWidth onClick={handleStopCalibration}>
              {t('calFinishNow', currentLanguage)}
            </ActionButton>
            <ActionButton variant="outline" size="md" fullWidth onClick={handleReset}>
              {t('calCancel', currentLanguage)}
            </ActionButton>
          </div>
        </SurfaceCard>
      )}

      {/* Ended without valid period */}
      {calibrationEndedWithoutPeriod && (
        <SurfaceCard padding="lg" className="text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('calFailedTitle', currentLanguage)}
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
            {t('calNoSensorDesc', currentLanguage)}
          </p>
          <div className="space-y-2">
            <ActionButton variant="primary" size="lg" fullWidth onClick={handleStartSimulation}>
              <Play className="w-4 h-4" />
              <span>{t('calStartSim', currentLanguage)}</span>
            </ActionButton>
            <ActionButton variant="outline" size="md" fullWidth onClick={() => void handleStartCalibration()}>
              <RotateCcw className="w-4 h-4" />
              <span>{t('calRetrySensor', currentLanguage)}</span>
            </ActionButton>
          </div>
        </SurfaceCard>
      )}

      {/* Completed analysis */}
      {calibrationComplete && (
        <SurfaceCard padding="lg" className="space-y-4">
          <div className="flex items-center justify-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <Activity className="w-6 h-6 text-[#0369A1] dark:text-[#7DD3FC]" />
            <h2 className="text-xl font-bold m-0">{t('calCompleteTitle', currentLanguage)}</h2>
          </div>

          {rollPeriodResult.sensorStatus === 'simulated' && (
            <SurfaceCard tone="info" padding="sm" className="text-xs text-center">
              {t('calSimBanner', currentLanguage)}
            </SurfaceCard>
          )}

          {rollPeriodResult.parametricRollRisk && rollPeriodResult.parametricRollReason && (
            <SurfaceCard tone="danger" padding="sm">
              <div className="flex items-start gap-2 text-xs sm:text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>{rollPeriodResult.parametricRollReason}</div>
              </div>
            </SurfaceCard>
          )}

          {driftStatus.drifted && driftStatus.message && (
            <SurfaceCard tone="caution" padding="sm">
              <div className="flex items-start gap-2 text-xs sm:text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>{driftStatus.message}</div>
              </div>
            </SurfaceCard>
          )}

          {rollPeriodResult.period && (
            <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  {t('calCalcGm', currentLanguage)}
                </div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.GM.toFixed(3)} m
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  {t('calMeasGm', currentLanguage)}
                </div>
                <div className="text-xl font-mono font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                  {measuredGM.toFixed(3)} m
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  {t('rollPeriodLabel', currentLanguage)}
                </div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {rollPeriodResult.period.toFixed(2)} s
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  {t('calPitchPeriod', currentLanguage)}
                </div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {rollPeriodResult.pitchPeriod ? `${rollPeriodResult.pitchPeriod.toFixed(2)} s` : '—'}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#475569] dark:text-[#CBD5E1]">
                {t('calConfidence', currentLanguage)}
              </span>
              <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {Math.round(rollPeriodResult.confidence * 100)}%
              </span>
            </div>
            <div className="w-full bg-[#E2E8F0] dark:bg-[#1B2F48] rounded-full h-2.5 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${rollPeriodResult.confidence * 100}%`,
                  backgroundColor:
                    rollPeriodResult.confidence > 0.75
                      ? '#15803D'
                      : rollPeriodResult.confidence > 0.45
                      ? '#B45309'
                      : '#B91C1C',
                }}
              />
            </div>
          </div>

          {baselineSaved && (
            <p className="text-xs font-bold text-[#14532D] dark:text-[#86EFAC] text-center m-0">
              {t('calBaselineSaved', currentLanguage)}
            </p>
          )}

          <div className="space-y-2 pt-1">
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => onComplete(measuredGM, rollPeriodResult.confidence)}
            >
              {t('calApplyGm', currentLanguage)}
            </ActionButton>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <ActionButton variant="outline" size="sm" onClick={() => void handleSetBaseline()}>
                {t('calSaveBaseline', currentLanguage)}
              </ActionButton>
              <ActionButton variant="outline" size="sm" onClick={handleExportCSV}>
                <Download className="w-4 h-4" />
                <span>{t('exportCSVShort', currentLanguage)}</span>
              </ActionButton>
              <ActionButton variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="w-4 h-4" />
                <span>{t('calRunAgain', currentLanguage)}</span>
              </ActionButton>
            </div>
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
