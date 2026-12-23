/**
 * NeerVahak - Calibration Page
 * 30-second roll period measurement with offline FFT, parametric roll warning,
 * calm-harbor baseline drift tracking, and CSV export.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Download, AlertTriangle, Activity, ArrowLeft } from 'lucide-react';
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
  currentLanguage: _currentLanguage,
  onComplete,
  onCancel,
}: CalibrateProps): ReactNode {
  const [showCalibration, setShowCalibration] = useState(false);
  const [baselinePeriod, setBaselinePeriod] = useState<number | null>(null);
  const [baselineSavedMsg, setBaselineSavedMsg] = useState<string | null>(null);

  const rollPeriodResult = useRollPeriod(showCalibration, 30000);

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

  const handleStartCalibration = () => {
    setBaselineSavedMsg(null);
    setShowCalibration(true);
    rollPeriodResult.startCalibration();
  };

  const handleStopCalibration = () => {
    rollPeriodResult.stopCalibration();
    setShowCalibration(false);
  };

  const handleSetBaseline = async () => {
    if (!rollPeriodResult.period) return;
    const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period, boat.B);
    await saveBaselineRollPeriod(boat.id, rollPeriodResult.period, measuredGM);
    setBaselinePeriod(rollPeriodResult.period);
    setBaselineSavedMsg('Saved as new calm-harbor baseline.');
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

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Roll Calibration
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Vessel: <strong>{boat.name}</strong>
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onCancel}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </ActionButton>
      </div>

      {!showCalibration && !calibrationComplete && (
        <SurfaceCard padding="lg" className="text-center space-y-4">
          <div className="w-14 h-14 rounded-xl bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-center mx-auto">
            <Activity className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Roll Period Calibration
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
            Place your phone flat on the boat deck. Keep the vessel steady for 30 seconds.
          </p>

          {baselinePeriod && (
            <SurfaceCard tone="info" padding="sm" className="text-left text-xs sm:text-sm">
              <strong>Calm-Harbor Baseline ({boat.name}):</strong>{' '}
              <span className="font-mono font-bold tabular-nums">T₀ = {baselinePeriod.toFixed(2)} s</span>
            </SurfaceCard>
          )}

          <ActionButton variant="primary" size="lg" fullWidth onClick={handleStartCalibration}>
            <Activity className="w-5 h-5" />
            <span>Start 50 Hz Roll Capture</span>
          </ActionButton>

          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] m-0">
            Uses offline Radix-2 FFT + band-pass filter to reject engine vibration.
          </p>
        </SurfaceCard>
      )}

      {showCalibration && !calibrationComplete && (
        <SurfaceCard padding="lg" className="text-center space-y-4">
          <h2 className="text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Measuring Roll &amp; Pitch (50 Hz)…
          </h2>

          <div className="space-y-2">
            <div className="w-full bg-[#E2E8F0] dark:bg-[#1B2F48] rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-[#0369A1] dark:bg-[#38BDF8] transition-all duration-200"
                style={{ width: `${rollPeriodResult.calibrationProgress * 100}%` }}
              />
            </div>
            <p className="text-base font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] m-0">
              Roll: {rollPeriodResult.currentAngle.toFixed(1)}° • {rollPeriodResult.timeRemaining}s left
            </p>
            <p className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1] m-0">
              FFT Confidence: {Math.round(rollPeriodResult.spectralConfidence * 100)}% • Samples:{' '}
              {rollPeriodResult.sessionSamples.length}
            </p>
          </div>

          <ActionButton variant="caution" size="lg" fullWidth onClick={handleStopCalibration}>
            Finish &amp; Analyze Now
          </ActionButton>
        </SurfaceCard>
      )}

      {calibrationComplete && (
        <SurfaceCard padding="lg" className="space-y-4">
          <div className="flex items-center justify-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <Activity className="w-6 h-6 text-[#0369A1] dark:text-[#7DD3FC]" />
            <h2 className="text-xl font-bold m-0">FFT Roll Analysis Complete</h2>
          </div>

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
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">Calculated GM</div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.GM.toFixed(3)} m
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">Measured GM</div>
                <div className="text-xl font-mono font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                  {measuredGM.toFixed(3)} m
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">Roll Period</div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {rollPeriodResult.period.toFixed(2)} s
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">Pitch Period</div>
                <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {rollPeriodResult.pitchPeriod ? `${rollPeriodResult.pitchPeriod.toFixed(2)} s` : '—'}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#475569] dark:text-[#CBD5E1]">
                Spectral Peak-to-Noise Confidence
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

          {baselineSavedMsg && (
            <p className="text-xs font-bold text-[#14532D] dark:text-[#86EFAC] text-center m-0">
              {baselineSavedMsg}
            </p>
          )}

          <div className="space-y-2 pt-1">
            <ActionButton
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => onComplete(measuredGM, rollPeriodResult.confidence)}
            >
              Apply Measured GM &amp; Continue
            </ActionButton>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <ActionButton variant="outline" size="sm" onClick={() => void handleSetBaseline()}>
                Save Calm-Harbor Baseline
              </ActionButton>
              <ActionButton variant="outline" size="sm" onClick={handleExportCSV}>
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </ActionButton>
            </div>
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
