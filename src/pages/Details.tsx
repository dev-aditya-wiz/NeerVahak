/**
 * NeerVahak - Details Page
 * Technical details including GZ curve chart
 */

import React from 'react';
import type { BoatSpec, PhysicsResult } from '../engine/types';
import { boats } from '../data/boats.json';

interface DetailsProps {
  physics: PhysicsResult;
  boat: BoatSpec;
  currentLanguage: string;
  onBack: () => void;
}

export function Details({ physics, boat, currentLanguage, onBack }: DetailsProps): JSX.Element {
  const [showGZCurve, setShowGZCurve] = useState(true);

  const renderGZCurve = () => {
    const width = 400;
    const height = 250;
    const maxGZ = Math.max(...physics.GZCurve.map(p => p.GZ), 0.1);

    return (
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-4">
        <h3 className="font-semibold mb-3">GZ Curve (Righting Arm)</h3>
        <div className="text-xs text-muted-light dark:text-muted-dark mb-2">
          Angle of Vanishing Stability: {physics.vanishingStabilityAngle.toFixed(1)}°
        </div>

        <svg width={width} height={height} className="w-full">
          {/* Background */}
          <rect width={width} height={height} fill="none" stroke="none" />

          {/* Grid lines */}
          <g stroke="#e2e8f0" strokeDasharray="2,2">
            <line x1={0} y1={height * 0.8} x2={width} y2={height * 0.8} />
            <line x1={width * 0.33} y1={0} x2={width * 0.33} y2={height} />
            <line x1={width * 0.66} y1={0} x2={width * 0.66} y2={height} />
          </g>

          {/* GZ Curve */}
          <path
            d={physics.GZCurve.map((p, i) => {
              const x = (p.angle / 90) * width;
              const y = height - (p.GZ / maxGZ) * (height * 0.7);
              return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
            }).join(' ')}
            fill="none"
            stroke="#0369a1"
            strokeWidth={2}
          />

          {/* Data points */}
          {physics.GZCurve.map((p, i) => {
            if (i % 3 !== 0) return null;
            const x = (p.angle / 90) * width;
            const y = height - (p.GZ / maxGZ) * (height * 0.7);
            return (
              <circle key={i} cx={x} cy={y} r={3} fill="#059669" />
            );
          })}

          {/* X-axis */}
          <line x1={0} y1={height * 0.8} x2={width} y2={height * 0.8}
                stroke="#0f172a" strokeWidth={1} />

          {/* Y-axis */}
          <line x1={0} y1={0} x2={0} y2={height}
                stroke="#0f172a" strokeWidth={1} />

          {/* Labels */}
          <text x={5} y={height * 0.8 - 5} fontSize={10} fill="#475569">0°</text>
          <text x={width / 2} y={height * 0.8 - 5} fontSize={10} fill="#475569">45°</text>
          <text x={width - 10} y={height * 0.8 - 5} fontSize={10} fill="#475569">90°</text>

          <text x={-15} y={height * 0.7 + 4} fontSize={10} fill="#475569" textAnchor="middle">
            {maxGZ.toFixed(2)}m
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Technical Details</h1>
        </div>

        <div className="space-y-6">
          {/* Hydrostatic Properties */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <h2 className="text-xl font-bold mb-4">Hydrostatic Properties</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Length (L)</dt>
                <dd className="text-lg font-medium">{boat.L}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Beam (B)</dt>
                <dd className="text-lg font-medium">{boat.B}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Draft (T)</dt>
                <dd className="text-lg font-medium">{boat.T}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Block Coefficient</dt>
                <dd className="text-lg font-medium">{boat.Cb}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Waterplane Coef.</dt>
                <dd className="text-lg font-medium">{boat.Cwp}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Base KG</dt>
                <dd className="text-lg font-medium">{boat.KG_base}m</dd>
              </div>
            </div>
          </div>

          {/* Stability Metrics */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <h2 className="text-xl font-bold mb-4">Stability Metrics</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">KB (Keel to Buoyancy)</dt>
                <dd className="text-lg font-medium">{physics.KB.toFixed(3)}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">BM (Metacentric Radius)</dt>
                <dd className="text-lg font-medium">{physics.BM.toFixed(3)}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">KG (Center of Gravity)</dt>
                <dd className="text-lg font-medium">{physics.KG.toFixed(3)}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">GM (Metacentric Height)</dt>
                <dd className="text-lg font-medium">{physics.GM.toFixed(3)}m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Max Righting Arm</dt>
                <dd className="text-lg font-medium">{physics.maxGZ.toFixed(3)}m @ {physics.maxGZAngle}°</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Roll Period</dt>
                <dd className="text-lg font-medium">{physics.rollPeriod.toFixed(2)}s</dd>
              </div>
            </div>
          </div>

          {/* GZ Curve */}
          {showGZCurve && renderGZCurve()}

          {/* Safety Thresholds */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <h2 className="text-xl font-bold mb-4">Safety Thresholds</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-light">Safe Zone:</span>
                <span className="font-medium text-green-600">GM &gt; {boat.GM_safe}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-light">Caution Zone:</span>
                <span className="font-medium text-yellow-600">{boat.GM_caution}m &lt; GM &le; {boat.GM_safe}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-light">Danger Zone:</span>
                <span className="font-medium text-red-600">GM &le; {boat.GM_caution}m</span>
              </div>
            </div>
          </div>

          {/* GZ Curve Toggle */}
          <button
            className="btn btn-outline btn-sm w-full"
            onClick={() => setShowGZCurve(!showGZCurve)}
          >
            {showGZCurve ? 'Hide GZ Curve' : 'Show GZ Curve'}
          </button>

          <button
            className="btn btn-outline btn-sm w-full"
            onClick={onBack}
          >
            ← Back to Stability Check
          </button>
        </div>
      </div>
    </div>
  );
}