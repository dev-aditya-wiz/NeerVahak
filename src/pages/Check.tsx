/**
 * NeerVahak - Check Page
 * Main app interface
 */

import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { Boat3DViewer } from '../components/Boat3DViewer';
import { LoadInput } from '../components/LoadInput';
import { StabilityMeter } from '../components/StabilityMeter';
import { LanguageSelector } from '../components/LanguageSelector';

interface CheckProps {
  currentLanguage: string;
  onBack: () => void;
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  showCalibration: boolean;
  calibrationComplete: boolean;
  onCalibrationStart: () => void;
  onCalibrationStop: () => void;
  showDemoMode: () => void;
  onLoadChange: (load: LoadState) => void;
}

export function Check({
  currentLanguage,
  onBack,
  boat,
  load,
  physics,
  showCalibration,
  calibrationComplete,
  onCalibrationStart,
  onCalibrationStop,
  showDemoMode,
  onLoadChange,
}: CheckProps): JSX.Element {
  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button className="btn btn-outline btn-sm flex items-center gap-2" onClick={onBack}>← Back</button>
          <h2 className="text-2xl font-bold">{boat.name}</h2>
          <div className="flex items-center gap-4">
            <LanguageSelector currentLanguage={currentLanguage} onChange={() => {}} />
            <button className="btn btn-outline btn-sm" onClick={showDemoMode}>Demo</button>
          </div>
        </div>

        <Boat3DViewer boat={boat} physics={physics} load={load} currentLanguage={currentLanguage} />

        {showCalibration && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-4">
            <h3 className="font-semibold mb-2">Measuring Roll Period...</h3>
            <button className="btn btn-warning btn-sm" onClick={onCalibrationStop}>Stop Calibration</button>
          </div>
        )}

        <LoadInput load={load} onChange={onLoadChange} boat={boat} currentLanguage={currentLanguage} />
        <StabilityMeter physics={physics} boat={boat} currentLanguage={currentLanguage} />

        {!showCalibration && !calibrationComplete && (
          <div className="mt-6">
            <button className="btn btn-outline btn-large w-full sm:w-auto" onClick={onCalibrationStart}>
              Calibrate with Roll
            </button>
            <p className="text-xs text-muted-light dark:text-muted-dark mt-2">
              Optional: Hold phone flat on deck
            </p>
          </div>
        )}
      </div>
    </div>
  );
}