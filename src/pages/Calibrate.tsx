/**
 * NeerVahak - Calibration Page
 * 30-second roll period measurement
 */

import React from 'react';
import { useRollPeriod } from '../hooks/useRollPeriod';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';
import { estimateGMFromRollPeriod } from '../engine/physics';
import { boats } from '../data/boats.json';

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
  load,
  physics,
  currentLanguage,
  onComplete,
  onCancel
}: CalibrateProps): JSX.Element {
  const [showCalibration, setShowCalibration] = useState(false);
  const [calibrationComplete, setCalibrationComplete] = useState(false);

  const rollPeriodResult = useRollPeriod(showCalibration, 30000);

  useEffect(() => {
    if (rollPeriodResult.confidence > 0.7 && rollPeriodResult.period) {
      const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period, boat.B);
      setCalibrationComplete(true);
      onComplete(measuredGM, rollPeriodResult.confidence);
    }
    if (!rollPeriodResult.isMeasuring && rollPeriodResult.confidence > 0.3) {
      const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period!, boat.B);
      setCalibrationComplete(true);
      onComplete(measuredGM, rollPeriodResult.confidence);
    }
  }, [rollPeriodResult]);

  const handleStartCalibration = () => {
    setShowCalibration(true);
    setCalibrationComplete(false);
    rollPeriodResult.startCalibration();
  };

  const handleStopCalibration = () => {
    rollPeriodResult.stopCalibration();
    setCalibrationComplete(false);
    setShowCalibration(false);
  };

  const messages = {
    en: {
      title: 'Roll Period Calibration',
      place_phone: 'Place phone flat on the boat deck',
      stable: 'Keep the boat stable, avoid waves',
      measuring: 'Measuring roll period...',
      complete: 'Calibration Complete',
      confidence: 'Confidence',
      gm_measured: 'Measured GM',
      gm_calculated: 'Calculated GM',
      fused_gm: 'Fused GM',
      start: 'Start Calibration',
      stop: 'Stop Calibration',
    }
  };

  const m = messages.en; // Simplified for all languages

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-md mx-auto px-4 py-8">
        <button
          className="btn btn-outline btn-sm mb-6"
          onClick={onCancel}
        >
          ← Cancel
        </button>

        {!showCalibration && !calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 text-center">
            <h2 className="text-2xl font-bold mb-4">{m.title}</h2>
            <p className="text-muted-light dark:text-muted-dark mb-6">
              {m.place_phone}
            </p>

            <div className="space-y-3 mb-6">
              <button
                className="w-full btn btn-primary btn-large"
                onClick={handleStartCalibration}
              >
                {m.start}
              </button>

              <p className="text-xs text-muted-light dark:text-muted-dark">
                Hold phone still on a flat surface for 30 seconds
              </p>
            </div>
          </div>
        )}

        {showCalibration && !calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 text-center">
            <h3 className="text-xl font-semibold mb-4">{m.measuring}</h3>

            <div className="mb-4">
              <div className="w-full bg-border-light dark:bg-border-dark rounded-full h-2 mb-2">
                <div
                  className="h-full bg-primary-light dark:bg-primary-dark rounded-full transition-all duration-300"
                  style={{ width: `${rollPeriodResult.calibrationProgress * 100}%` }}
                />
              </div>
              <p className="text-sm text-muted-light dark:text-muted-dark">
                {m.place_phone}
              </p>
              <p className="text-xs text-muted-light dark:text-muted-dark mt-1">
                {m.stable}
              </p>
              <div className="text-xs text-muted-light dark:text-muted-dark mt-2">
                {Math.round(rollPeriodResult.confidence * 100)}% • {rollPeriodResult.timeRemaining}s left
              </div>
            </div>

            <button
              className="btn btn-warning btn-sm"
              onClick={handleStopCalibration}
            >
              {m.stop}
            </button>
          </div>
        )}

        {calibrationComplete && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 text-center">
            <h3 className="text-2xl font-bold mb-4">{m.complete}</h3>

            {rollPeriodResult.period && (
              <div className="space-y-3 mb-6">
                <div>
                  <p className="text-muted-light">{m.gm_calculated}</p>
                  <p className="text-xl font-bold">{physics.GM.toFixed(3)}m</p>
                </div>

                <div>
                  <p className="text-muted-light">{m.gm_measured}</p>
                  <p className="text-xl font-bold text-accent-light">
                    {estimateGMFromRollPeriod(rollPeriodResult.period, boat.B).toFixed(3)}m
                  </p>
                </div>

                <div>
                  <p className="text-muted-light">Roll Period</p>
                  <p className="text-xl font-bold">{rollPeriodResult.period.toFixed(2)}s</p>
                </div>

                <div className="pt-3 border-t border-border-light dark:border-border-dark">
                  <p className="text-muted-light">{m.confidence}</p>
                  <div className="w-full bg-border-light dark:bg-border-dark rounded-full h-2">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${rollPeriodResult.confidence * 100}%`,
                        backgroundColor: rollPeriodResult.confidence > 0.8 ? '#059669' :
                                           rollPeriodResult.confidence > 0.5 ? '#d97706' : '#dc2626'
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              className="btn btn-primary btn-large"
              onClick={() => {
                const measuredGM = rollPeriodResult.period
                  ? estimateGMFromRollPeriod(rollPeriodResult.period, boat.B)
                  : physics.GM;
                onComplete(measuredGM, rollPeriodResult.confidence);
              }}
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}