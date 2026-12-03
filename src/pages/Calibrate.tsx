/**
 * NeerVahak - Calibration Page
 * 30-second roll period measurement with offline FFT, parametric roll warning,
 * calm-harbor baseline drift tracking (MGN 526 §1.8 & §6.1), and CSV export.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Download, AlertTriangle, Activity } from 'lucide-react';
import { useRollPeriod } from '../hooks/useRollPeriod';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';
import { estimateGMFromRollPeriod } from '../engine/physics';
import {
  loadBaselineRollPeriod,
  saveBaselineRollPeriod,
  saveCalibration,
  checkRollPeriodDrift,
} from '../utils/storage';
import { LiquidWaterBackground } from '../components/LiquidWaterBackground';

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

  // Load calm-harbor baseline for this craft
  useEffect(() => {
    let mounted = true;
    loadBaselineRollPeriod(boat.id)
      .then((rec) => {
        if (mounted && rec) {
          setBaselinePeriod(rec.baselineRollPeriod);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [boat.id]);

  // Derived completion state (avoids synchronous setState in effect)
  const calibrationComplete =
    !rollPeriodResult.isMeasuring &&
    rollPeriodResult.period !== null &&
    rollPeriodResult.sessionSamples.length >= 10;

  // Auto-save initial baseline if none exists yet once a confident measurement finishes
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
    <div className="relative min-h-screen bg-[#041627] text-white overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant="calm" />
      </div>
      <div className="relative z-10 max-w-lg mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button className="btn btn-outline btn-sm mb-6" onClick={onCancel}>
          ← Cancel
        </button>

        {!showCalibration && !calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 text-center space-y-4">
            <h2 className="text-2xl font-bold m-0 border-0 pb-0">Roll Period Calibration</h2>
            <p className="text-muted-light dark:text-muted-dark m-0">
              Place phone flat on the boat deck. Keep the boat steady for 30 seconds.
            </p>

            {baselinePeriod && (
              <div className="p-3 rounded-xl bg-sky-500/15 border border-sky-300/35 text-xs text-left text-sky-100">
                <strong className="text-white">Calm-Harbor Baseline ({boat.name}):</strong> T₀ = {baselinePeriod.toFixed(2)} s
              </div>
            )}

            <button
              className="w-full btn btn-primary btn-large"
              onClick={handleStartCalibration}
            >
              Start 50 Hz Roll Capture
            </button>

            <p className="text-xs text-muted-light dark:text-muted-dark m-0">
              Uses offline Radix-2 FFT + band-pass filter to reject engine vibration.
            </p>
          </div>
        )}

        {showCalibration && !calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 text-center space-y-4">
            <h3 className="text-xl font-semibold m-0">Measuring roll &amp; pitch (50 Hz)...</h3>

            <div>
              <div className="w-full bg-border-light dark:bg-border-dark rounded-full h-3 mb-2 overflow-hidden">
                <div
                  className="h-full bg-primary-light dark:bg-primary-dark rounded-full transition-all duration-300"
                  style={{ width: `${rollPeriodResult.calibrationProgress * 100}%` }}
                />
              </div>
              <p className="text-sm font-semibold m-0">
                Live Roll: {rollPeriodResult.currentAngle.toFixed(1)}° • {rollPeriodResult.timeRemaining}s left
              </p>
              <p className="text-xs text-muted-light dark:text-muted-dark mt-1 m-0">
                FFT Confidence: {Math.round(rollPeriodResult.spectralConfidence * 100)}% • Samples: {rollPeriodResult.sessionSamples.length}
              </p>
            </div>

            <button
              className="btn btn-warning w-full"
              onClick={handleStopCalibration}
            >
              Finish &amp; Analyze Now
            </button>
          </div>
        )}

        {calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-center gap-2">
              <Activity className="w-6 h-6 text-accent-light dark:text-accent-dark" />
              <h3 className="text-2xl font-bold m-0">FFT Roll Analysis Complete</h3>
            </div>

            {/* Parametric / Synchronous Roll Warning */}
            {rollPeriodResult.parametricRollRisk && rollPeriodResult.parametricRollReason && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>{rollPeriodResult.parametricRollReason}</div>
              </div>
            )}

            {/* Baseline Drift Warning (MGN 526 §1.8 & §6.1) */}
            {driftStatus.drifted && driftStatus.message && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>{driftStatus.message}</div>
              </div>
            )}

            {rollPeriodResult.period && (
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
                  <div className="text-xs text-muted-light">Calculated GM</div>
                  <div className="text-xl font-bold">{physics.GM.toFixed(3)} m</div>
                </div>
                <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
                  <div className="text-xs text-muted-light">Measured GM</div>
                  <div className="text-xl font-bold text-accent-light dark:text-accent-dark">
                    {measuredGM.toFixed(3)} m
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
                  <div className="text-xs text-muted-light">Roll Period (T_roll)</div>
                  <div className="text-xl font-bold">{rollPeriodResult.period.toFixed(2)} s</div>
                </div>
                <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
                  <div className="text-xs text-muted-light">Pitch Period (T_pitch)</div>
                  <div className="text-xl font-bold">
                    {rollPeriodResult.pitchPeriod ? `${rollPeriodResult.pitchPeriod.toFixed(2)} s` : '—'}
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-light">Spectral Peak-to-Noise Confidence</span>
                <span className="font-bold">{Math.round(rollPeriodResult.confidence * 100)}%</span>
              </div>
              <div className="w-full bg-border-light dark:bg-border-dark rounded-full h-2.5 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${rollPeriodResult.confidence * 100}%`,
                    backgroundColor:
                      rollPeriodResult.confidence > 0.75
                        ? '#059669'
                        : rollPeriodResult.confidence > 0.45
                        ? '#d97706'
                        : '#dc2626',
                  }}
                />
              </div>
            </div>

            {baselineSavedMsg && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 text-center m-0">
                {baselineSavedMsg}
              </p>
            )}

            <div className="space-y-2 pt-2">
              <button
                type="button"
                className="btn btn-primary btn-large w-full"
                onClick={() => onComplete(measuredGM, rollPeriodResult.confidence)}
              >
                Apply Measured GM &amp; Continue
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSetBaseline}
                  className="btn btn-outline text-xs py-2.5 border border-border-light dark:border-border-dark"
                >
                  Save Calm-Harbor Baseline
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="btn btn-outline text-xs py-2.5 border border-border-light dark:border-border-dark flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Export Roll Session (CSV)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
