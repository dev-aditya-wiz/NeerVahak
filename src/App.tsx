import { useState, useEffect, useMemo } from 'react';
import { Home } from './pages/Home';
import { Check } from './pages/Check';
import { DemoMode } from './pages/DemoMode';
import { Details } from './pages/Details';
import { Calibrate } from './pages/Calibrate';
import { useRollPeriod } from './hooks/useRollPeriod';
import { calculatePhysics, estimateGMFromRollPeriod, fuseGM } from './engine/physics';
import type { BoatSpec, LoadState, PhysicsResult } from './engine/types';
import { speakWithFallback } from './utils/voice';

export function App(): JSX.Element {
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [selectedBoat, setSelectedBoat] = useState<BoatSpec | null>(null);
  const [load, setLoad] = useState<LoadState>({
    items: [],
    totalWeight: 0,
    totalCatchWeight: 0,
    totalCrewWeight: 0,
    totalFuelWeight: 0,
    totalGearWeight: 0,
    totalIceWeight: 0,
  });
  const [currentPhysics, setCurrentPhysics] = useState<PhysicsResult | null>(null);
  const [currentPhase, setCurrentPhase] = useState<'home' | 'check' | 'demo' | 'demo-detail' | 'details' | 'calibrate'>('home');
  const [showCalibration, setShowCalibration] = useState(false);
  const [calibrationComplete, setCalibrationComplete] = useState(false);

  // Sensor integration
  const rollPeriodResult = useRollPeriod(showCalibration, 30000);

  const physics = useMemo(() => {
    if (!selectedBoat) return null;

    const basePhysics = calculatePhysics(selectedBoat, load);

    if (rollPeriodResult.period && rollPeriodResult.confidence > 0.5) {
      const measuredGM = estimateGMFromRollPeriod(
        rollPeriodResult.period,
        selectedBoat.B
      );
      const { fusedGM } = fuseGM(
        basePhysics.GM,
        measuredGM,
        rollPeriodResult.confidence
      );

      return {
        ...basePhysics,
        GM: fusedGM,
        verdict: basePhysics.verdict,
        confidence: rollPeriodResult.confidence,
        GM_measured: measuredGM,
      };
    }

    return basePhysics;
  }, [selectedBoat, load, rollPeriodResult.period, rollPeriodResult.confidence]);

  useEffect(() => {
    if (physics) setCurrentPhysics(physics);
  }, [physics]);

  // Handle calibration completion
  useEffect(() => {
    if (rollPeriodResult.confidence > 0.7 && rollPeriodResult.period) {
      setCalibrationComplete(true);
    }
    if (!rollPeriodResult.isMeasuring && rollPeriodResult.confidence > 0) {
      setCalibrationComplete(true);
    }
  }, [rollPeriodResult]);

  // Trigger voice alert on verdict change
  useEffect(() => {
    if (currentPhysics && calibrationComplete) {
      speakWithFallback(currentPhysics.verdict as any, currentLanguage);
    }
  }, [currentPhysics?.verdict, currentLanguage, calibrationComplete]);

  const handleLoadChange = (newLoad: LoadState) => {
    setLoad(newLoad);
  };

  const handleStartCalibration = () => {
    setShowCalibration(true);
    setCalibrationComplete(false);
    rollPeriodResult.startCalibration();
  };

  const handleStopCalibration = () => {
    rollPeriodResult.stopCalibration();
    setShowCalibration(false);
  };

  const handleCalibrationComplete = (measuredGM: number, confidence: number) => {
    setShowCalibration(false);
    if (selectedBoat) {
      const basePhysics = calculatePhysics(selectedBoat, load);
      const fusedGM = fuseGM(basePhysics.GM, measuredGM, confidence).fusedGM;
      setCurrentPhysics({
        ...basePhysics,
        GM: fusedGM,
        confidence,
        GM_measured: measuredGM,
      });
    }
  };

  const handleDemoScenario = (boat: BoatSpec, demoLoad: LoadState) => {
    setSelectedBoat(boat);
    setLoad(demoLoad);
    setCurrentPhase('check');
  };

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      {currentPhase === 'home' && (
        <Home
          currentLanguage={currentLanguage}
          onSelectBoat={(boat) => {
            setSelectedBoat(boat);
            setCurrentPhase('check');
          }}
        />
      )}

      {currentPhase === 'check' && selectedBoat && (() => {
        const physics = calculatePhysics(selectedBoat, load);
        if (!physics) return null;
        return (
          <Check
            currentLanguage={currentLanguage}
            onBack={() => {
              setSelectedBoat(null);
              setLoad({
                items: [],
                totalWeight: 0,
                totalCatchWeight: 0,
                totalCrewWeight: 0,
                totalFuelWeight: 0,
                totalGearWeight: 0,
                totalIceWeight: 0,
              });
              setCurrentPhase('home');
            }}
            boat={selectedBoat}
            load={load}
            physics={physics}
            showCalibration={showCalibration}
            calibrationComplete={calibrationComplete}
            onCalibrationStart={handleStartCalibration}
            onCalibrationStop={handleStopCalibration}
            showDemoMode={() => setCurrentPhase('demo')}
            onLoadChange={handleLoadChange}
          />
        );
      })()}
      {currentPhase === 'demo' && (
        <DemoMode
          currentLanguage={currentLanguage}
          onBack={() => setCurrentPhase('check')}
          onScenarioSelect={handleDemoScenario}
        />
      )}

      {currentPhase === 'details' && selectedBoat && currentPhysics && (
        <Details
          physics={currentPhysics}
          boat={selectedBoat}
          currentLanguage={currentLanguage}
          onBack={() => setCurrentPhase('check')}
        />
      )}

      {currentPhase === 'calibrate' && selectedBoat && currentPhysics && (
        <Calibrate
          boat={selectedBoat}
          load={load}
          physics={currentPhysics}
          currentLanguage={currentLanguage}
          onComplete={handleCalibrationComplete}
          onCancel={() => {
            setShowCalibration(false);
            setCurrentPhase('check');
          }}
        />
      )}
    </div>
  );
}

export default App;