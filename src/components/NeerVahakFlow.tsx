/**
 * NeerVahak - Main Check View (4-Step Flow)
 */
import React, { useState } from 'react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { BoatSelector } from '../components/BoatSelector';
import { LoadInput } from '../components/LoadInput';
import { StabilityMeter } from '../components/StabilityMeter';

interface NeerVahakFlowProps {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  step: number;
}

export function NeerVahakFlow({ boat, load, physics, step }: NeerVahakFlowProps) {
  return (
    <div className="max-w-md mx-auto p-4 space-y-6">
      {/* Step 1: Craft & Load */}
      {step === 1 && (
        <div className="card">
          <h2 className="text-sm font-bold text-accent-light mb-4">01 • CRAFT & LOAD INPUT</h2>
          <div className="mb-4">
            <h3 className="font-semibold text-fg-light">SELECT CRAFT PROFILE</h3>
            <p className="text-success-light font-medium">{boat.name} ✓</p>
          </div>
          <LoadInput load={load} onChange={() => {}} boat={boat} currentLanguage="en" />
          <button className="btn btn-primary w-full mt-4">Proceed to Capture →</button>
        </div>
      )}

      {/* Step 2: Motion Capture */}
      {step === 2 && (
        <div className="card">
          <h2 className="text-sm font-bold text-accent-light mb-4">02 • MOTION CAPTURE</h2>
          <div className="border rounded-xl p-4 mb-4">
            <p className="font-semibold">"Place Phone Flat on Deck"</p>
            <p className="text-sm text-muted">Sensor check: IMU / Accelerometer OK</p>
          </div>
          <div className="flex justify-center my-6">
            <div className="w-24 h-24 rounded-full border-4 border-accent-light flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-accent-light" />
            </div>
          </div>
          <div className="text-center font-bold text-xl mb-4">DECK TILT INDICATOR: {(physics.GM * 10).toFixed(1)}° Heel</div>
          <div className="h-24 bg-border-light rounded-lg flex items-center">
            {/* SVG Waveform placeholder */}
          </div>
          <button className="btn btn-success w-full mt-4">Capture Complete (15s) ✓</button>
        </div>
      )}

      {/* Step 3: Explainable Review */}
      {step === 3 && (
        <div className="card">
          <h2 className="text-sm font-bold text-accent-light mb-4">03 • EXPLAINABLE REVIEW</h2>
          <StabilityMeter physics={physics} boat={boat} currentLanguage="en" />
          <button className="btn btn-primary w-full mt-4">Store Record Offline ✓</button>
        </div>
      )}

      {/* Step 4: Offline Architecture */}
      {step === 4 && (
        <div className="card space-y-4">
          <h2 className="text-sm font-bold text-accent-light mb-4">04 • OFFLINE ARCHITECTURE</h2>
          <div className="border-l-4 border-success-light pl-4">
            <p className="font-bold text-success-light">ZERO GSM REQUIRED 100% LOCAL</p>
            <p className="text-sm">Autonomous edge smartphone client</p>
          </div>
          <div className="border p-4 rounded-lg">
            <h4 className="font-bold">Local Craft Library</h4>
            <p className="text-sm text-muted">IndexedDB Vessel Store</p>
          </div>
          <div className="border p-4 rounded-lg">
            <h4 className="font-bold">Offline Math Engine</h4>
            <p className="text-sm text-muted">Service Worker + Cache API</p>
          </div>
          <button className="btn btn-outline w-full mt-4">Export CSV / PDF Log</button>
        </div>
      )}
    </div>
  );
}