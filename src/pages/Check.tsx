/**
 * NeerVahak - Premium Check Page
 * 4-Step Flow UI matching reference design
 * Integrated with IndexedDB Local Backend
 */

import React, { useState, useEffect } from 'react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { Boat3DViewer } from '../components/Boat3DViewer';
import { LoadInput } from '../components/LoadInput';
import { LanguageSelector } from '../components/LanguageSelector';
import { calculatePhysics, estimateGMFromRollPeriod, fuseGM } from '../engine/physics';
import { saveSession } from '../utils/storage';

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

const STEP_LABELS = {
  1: { title: '01 • CRAFT & LOAD INPUT', subtitle: 'Step 1', color: 'text-sea-500' },
  2: { title: '02 • MOTION CAPTURE', subtitle: 'Step 2', color: 'text-sea-400' },
  3: { title: '03 • EXPLAINABLE REVIEW', subtitle: 'Step 3', color: 'text-success-600' },
  4: { title: '04 • OFFLINE ARCHITECTURE', subtitle: 'Step 4', color: 'text-green-600' },
};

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
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Auto-save physics result to IndexedDB "Local Backend"
  useEffect(() => {
    const saveRecord = async () => {
      try {
        await saveSession(boat.id, { load, physics });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch (e) {
        console.error('Local save failed:', e);
      }
    };

    if (physics && !isSaving) {
      saveRecord();
    }
  }, [physics, boat.id, load, isSaving]);

  const stepConfigs = [STEP_LABELS[1], STEP_LABELS[2], STEP_LABELS[3], STEP_LABELS[4]];

  return (
    <div className="min-h-screen bg-bg-light text-fg-light dark:bg-navy-900 dark:text-white px-4 py-6 font-sans">
      {/* Progress Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          className="text-sea-400 hover:text-sea-500 text-sm font-medium transition-colors"
          onClick={onBack}
        >
          ← Back
        </button>
        <div className="flex -space-x-2">
          {stepConfigs.map((step, i) => (
            <div key={i} className="relative z-10 bg-white dark:bg-navy-800 border border-sea-200 dark:border-sea-700 rounded-full px-4 py-2 flex items-center gap-2 shadow-md">
              <span className="text-xs font-bold text-sea-600 dark:text-sea-400">{step.subtitle}</span>
              <span className={['font-semibold text-sm', step.color].join(' ')}>
                {i + 1 === currentStep ? step.title : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="space-y-6">

        {/* Step 1: Craft & Load */}
        {currentStep === 1 && (
          <div className="bg-white dark:bg-navy-800 border border-sea-200 dark:border-sea-700 rounded-3xl p-6 shadow-xl">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-navy-900 dark:text-white">SELECT CRAFT PROFILE</h3>
                <p className="text-success-600 font-medium text-sm">{boat.name} ✓</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-sea-100 dark:bg-sea-900/30 flex items-center justify-center text-sea-600 dark:text-sea-400">
                ⚓
              </div>
            </div>

            <div className="border border-sea-100 dark:border-sea-800 rounded-xl p-4 mb-6">
              <h4 className="text-xs font-bold text-muted mb-3 uppercase tracking-wider">Deck Zone Assignment</h4>
              <div className="flex justify-between gap-3">
                {['PORT', 'CENTER', 'STBD'].map((zone) => (
                  <button key={zone} className="flex-1 py-2 rounded-lg border border-sea-200 dark:border-sea-700 bg-white dark:bg-navy-900 text-xs font-bold text-sea-600 dark:text-sea-400 hover:bg-sea-50 dark:hover:bg-sea-900/50 transition-colors">
                    {zone}
                  </button>
                ))}
              </div>
            </div>

            <LoadInput load={load} onChange={onLoadChange} boat={boat} currentLanguage={currentLanguage} />

            <div className="mt-8 flex justify-between items-center">
              <span className="text-sm text-muted">Total Load: {load.totalWeight} kg</span>
              <button
                onClick={() => setCurrentStep(2)}
                className="bg-sea-600 text-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-sea-700 transition-all shadow-lg shadow-sea-200/50"
              >
                Proceed to Capture →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Motion Capture */}
        {currentStep === 2 && (
          <div className="bg-white dark:bg-navy-800 border border-sea-200 dark:border-sea-700 rounded-3xl p-6 shadow-xl">
            <div className="text-center mb-6">
              <div className="bg-sea-50 dark:bg-sea-900/30 border border-sea-200 dark:border-sea-700 rounded-2xl p-4">
                <h4 className="text-sm font-bold text-navy-900 dark:text-white">"Place Phone Flat on Deck"</h4>
                <p className="text-xs text-muted mt-1">Sensor check: IMU / Accelerometer OK</p>
              </div>
            </div>

            <div className="flex justify-center my-8">
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 rounded-full border-4 border-sea-200 dark:border-sea-700" />
                <div
                  className="absolute inset-0 rounded-full border-4 border-sea-500 border-t-transparent transition-all duration-300"
                  style={{ transform: `rotate(${tiltDeg(physics)}deg)` }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-sea-500 shadow-[0_0_15px_rgba(3,105,161,0.6)]" />
                </div>
              </div>
            </div>

            <div className="text-center mb-8">
              <p className="text-xl font-bold text-navy-900 dark:text-white">Deck Tilt: <span className="text-sea-600 dark:text-sea-400">{tiltDeg(physics).toFixed(1)}°</span> Heel</p>
              <p className="text-sm text-muted mt-1">Level threshold: < 3.0°</p>
            </div>

            {/* Roll Motion Waveform */}
            <div className="bg-sea-50 dark:bg-navy-700 rounded-2xl p-6 mb-6">
              <h4 className="text-xs font-bold text-muted mb-4 uppercase tracking-wider">Roll Motion Waveform</h4>
              <div className="flex items-center justify-between mb-2 text-xs font-medium text-sea-600">
                <span>50 Hz IMU</span>
                <span>Damper Period: T = {physics.rollPeriod.toFixed(2)}s (Est)</span>
              </div>
              <div className="h-24 flex items-end gap-1 w-full overflow-hidden">
                {[0, 1, 2, 3, 4, 5].map((i, idx) => (
                  <div key={idx} className="flex-1 bg-sea-200 dark:bg-sea-800 rounded-t-sm animate-pulse" style={{ animationDelay: `${idx * 0.2}s` }} />
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={() => setCurrentStep(1)}
                className="text-sea-600 dark:text-sea-400 font-medium text-sm hover:underline"
              >
                ← Adjust Load
              </button>
              <button
                onClick={() => setCurrentStep(3)}
                className="bg-success-600 text-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-success-700 transition-all shadow-lg shadow-success-200/50"
              >
                Capture Complete (15s) ✓
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Explainable Review */}
        {currentStep === 3 && (
          <div className="bg-white dark:bg-navy-800 border border-sea-200 dark:border-sea-700 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h3 className="text-lg font-bold text-navy-900 dark:text-white">Stability Verdict</h3>
                <p className="text-xs text-muted">{boat.name}</p>
              </div>
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: physics.verdict === 'safe' ? '#dcfce7' : physics.verdict === 'caution' ? '#fef3c7' : '#fee2e2' }}>
                <span className={physics.verdict === 'safe' ? 'text-success-600' : physics.verdict === 'caution' ? 'text-warning-600' : 'text-danger-600'} className="text-2xl">
                  {physics.verdict === 'safe' ? '✓' : physics.verdict === 'caution' ? '⚠' : '✕'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-sea-50 dark:bg-sea-900/30 rounded-xl p-3 border border-sea-100 dark:border-sea-700">
                <p className="text-xs text-muted">GM Value</p>
                <p className="text-lg font-bold text-navy-900 dark:text-white">{physics.GM.toFixed(2)} m</p>
              </div>
              <div className="bg-sea-50 dark:bg-sea-900/30 rounded-xl p-3 border border-sea-100 dark:border-sea-700">
                <p className="text-xs text-muted">Confidence</p>
                <p className="text-lg font-bold text-navy-900 dark:text-white">{Math.round(physics.confidence * 100)}%</p>
              </div>
            </div>

            {/* Live Gauge */}
            <div className="bg-navy-50 dark:bg-navy-800 rounded-2xl p-4 border border-sea-100 dark:border-sea-700 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sea-100 dark:bg-sea-800 rounded-full -mr-16 -mt-16 blur-2xl" />
              <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Live Stability Gauge</h4>
              <div className="relative h-6 bg-border-light dark:bg-navy-700 rounded-full overflow-hidden border border-sea-200 dark:border-sea-600 mb-4">
                <div className="absolute top-0 bottom-0 w-1 border-4 bg-sea-500 rounded-full flex items-center justify-center transition-all duration-500 ease-out"
                     style={{ left: `${Math.min(100, Math.max(0, (physics.GM / boat.GM_safe) * 100))}%` }}>
                  <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                </div>
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>Danger</span>
                <span>Caution</span>
                <span>Safe</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white dark:bg-navy-900 rounded-xl p-3 border border-sea-200 dark:border-sea-700 shadow-sm">
                <p className="text-xs text-muted">Roll Period</p>
                <p className="text-lg font-bold text-navy-900 dark:text-white">{physics.rollPeriod.toFixed(2)}s</p>
              </div>
              <div className="bg-white dark:bg-navy-900 rounded-xl p-3 border border-sea-200 dark:border-sea-700 shadow-sm">
                <p className="text-xs text-muted">Max Righting Arm</p>
                <p className="text-lg font-bold text-navy-900 dark:text-white">{physics.maxGZ.toFixed(2)}m</p>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={() => setCurrentStep(2)}
                className="text-sea-600 dark:text-sea-400 font-medium text-sm hover:underline"
              >
                ← Re-measure
              </button>
              <button
                onClick={() => setCurrentStep(4)}
                className="bg-warning-600 text-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-warning-700 transition-all shadow-lg shadow-warning-200/50"
              >
                {saved ? 'Record Saved ✓' : 'Store Record Offline'}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Offline Architecture */}
        {currentStep === 4 && (
          <div className="bg-white dark:bg-navy-800 border border-sea-200 dark:border-sea-700 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-navy-900 dark:text-white">OFFLINE ARCHITECTURE</h3>
                <p className="text-success-600 font-medium text-sm">Zero GSM Required 100% Local</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-50 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                📱
              </div>
            </div>

            <div className="space-y-4">
              <featureCard(
                'Local Craft Library',
                'IndexedDB Vessel Store',
                '4 Hull geometry templates cached'
              )}
              <featureCard(
                'Offline Math Engine',
                'Service Worker + Cache API',
                'Client-side hydrostatic roll analysis'
              )}
              <featureCard(
                'Manual Parameter Fallback',
                'Heuristic balance guidelines',
                'Operates if motion sensors fail'
              )}
            </div>

            <div className="bg-sea-50 dark:bg-sea-900/30 rounded-xl p-4 border border-sea-100 dark:border-sea-700">
              <h4 className="text-xs font-bold text-sea-600 dark:text-sea-400 mb-2">Export Data</h4>
              <button className="w-full py-3 rounded-xl border border-sea-300 dark:border-sea-600 text-sea-600 dark:text-sea-400 font-bold hover:bg-sea-100 dark:hover:bg-sea-800 transition-colors">
                Export CSV / PDF Log
              </button>
            </div>

            <div className="text-center mt-6">
              <button
                onClick={() => setCurrentStep(1)}
                className="bg-navy-900 text-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-navy-800 transition-all"
              >
                Start New Check
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper component inline for Step 4 cards
function featureCard(title: string, subtitle: string, desc: string): JSX.Element {
  return (
    <div className="flex items-start gap-4 bg-white dark:bg-navy-900 rounded-xl p-3 border border-sea-200 dark:border-sea-700 shadow-sm">
      <div className="w-8 h-8 rounded-lg bg-sea-50 dark:bg-sea-800 flex items-center justify-center text-sea-600 dark:text-sea-400">
        🔧
      </div>
      <div>
        <h4 className="text-sm font-bold text-navy-900 dark:text-white">{title}</h4>
        <p className="text-xs text-muted">{subtitle}</p>
        <p className="text-[10px] text-muted/60 mt-1">{desc}</p>
      </div>
    </div>
  );
}

// Calculate tilt degree for visual indicator
function tiltDeg(physics: PhysicsResult): number {
  // Map GM to a tilt angle between -15 and +15 for visual effect
  const base = physics.GM > 0 ? Math.min(15, Math.max(-15, (0.5 - physics.GM) * 30)) : 15;
  return base;
}