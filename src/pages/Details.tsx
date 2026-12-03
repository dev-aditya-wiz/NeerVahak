/**
 * NeerVahak - Details Page
 * Technical details including GZ curve chart, ShowMath drawers, and Wolfson Hull Paint Mark
 */

import { useState, type ReactNode } from 'react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { getFormulaExplanations, resolveDeckType } from '../engine/stability';
import { ShowMathAccordion } from '../components/ShowMathAccordion';
import { HullPaintMarkCard } from '../components/HullPaintMarkCard';
import { StabilityNoticeCard } from '../components/StabilityNoticeCard';
import { Mgn526ReferenceDrawer } from '../components/Mgn526ReferenceDrawer';
import { LiquidWaterBackground } from '../components/LiquidWaterBackground';

interface DetailsProps {
  physics: PhysicsResult;
  boat: BoatSpec;
  load?: LoadState;
  currentLanguage: string;
  onBack: () => void;
  onAdvanced?: () => void;
  onOpenStudio?: () => void;
}

const emptyLoad: LoadState = {
  items: [],
  totalWeight: 0,
  totalCatchWeight: 0,
  totalCrewWeight: 0,
  totalFuelWeight: 0,
  totalGearWeight: 0,
  totalIceWeight: 0,
};

export function Details({
  physics,
  boat,
  load = emptyLoad,
  currentLanguage: _currentLanguage,
  onBack,
  onAdvanced,
  onOpenStudio,
}: DetailsProps): ReactNode {
  const [showGZCurve, setShowGZCurve] = useState(true);
  const [showMgnGuide, setShowMgnGuide] = useState(false);
  const explanations = getFormulaExplanations(boat, load, physics);
  const deckType = resolveDeckType(boat);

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

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56">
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
              const y = height * 0.8 - (p.GZ / maxGZ) * (height * 0.68);
              return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
            }).join(' ')}
            fill="none"
            stroke="#0369a1"
            strokeWidth={2.5}
          />

          {/* Data points */}
          {physics.GZCurve.map((p, i) => {
            if (i % 3 !== 0) return null;
            const x = (p.angle / 90) * width;
            const y = height * 0.8 - (p.GZ / maxGZ) * (height * 0.68);
            return (
              <circle key={i} cx={x} cy={y} r={3.5} fill="#059669" />
            );
          })}

          {/* Axes */}
          <line x1={0} y1={height * 0.8} x2={width} y2={height * 0.8} stroke="#475569" strokeWidth={1} />
          <line x1={0} y1={0} x2={0} y2={height * 0.8} stroke="#475569" strokeWidth={1} />

          {/* Labels */}
          <text x={6} y={height * 0.92} fontSize={11} fill="#475569">0°</text>
          <text x={width / 2 - 10} y={height * 0.92} fontSize={11} fill="#475569">45°</text>
          <text x={width - 26} y={height * 0.92} fontSize={11} fill="#475569">90°</text>
          <text x={6} y={18} fontSize={11} fill="#475569">
            Max GZ: {maxGZ.toFixed(2)}m
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen bg-[#041627] text-white overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant="calm" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex justify-between items-center mb-4">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Technical Details</h1>
          <div className="flex gap-2">
            {onOpenStudio && (
              <button
                className="btn btn-outline btn-sm flex items-center gap-2"
                onClick={onOpenStudio}
              >
                CAD Studio
              </button>
            )}
            {onAdvanced && (
              <button
                className="btn btn-outline btn-sm flex items-center gap-2"
                onClick={onAdvanced}
              >
                Advanced
              </button>
            )}
          </div>
        </div>

        {/* Honest Safety Scope */}
        <div className="mb-6 p-3.5 rounded-2xl bg-sky-500/15 border border-sky-300/35 text-xs sm:text-sm text-sky-100">
          <strong className="text-white">Pre-Departure Decision-Support Aid:</strong> Estimates are based on parametric hull geometry, UK MCA MGN 526 (F), and IMO IS Code 2008. Not an IMO or classification-approved stability instrument.
        </div>

        <div className="space-y-6">
          {/* Hydrostatic Properties */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <h2 className="text-xl font-bold mb-4">Hydrostatic Properties ({deckType === 'open' ? 'Open Craft' : 'Decked Craft'})</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Length (L)</dt>
                <dd className="text-lg font-medium">{boat.L} m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Beam (B)</dt>
                <dd className="text-lg font-medium">{boat.B} m</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-light dark:text-muted-dark">Effective Draft (T)</dt>
                <dd className="text-lg font-medium">{(physics.effectiveDraft ?? boat.T).toFixed(2)} m</dd>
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
                <dt className="text-sm text-muted-light dark:text-muted-dark">Displacement</dt>
                <dd className="text-lg font-medium">{physics.displacement.toFixed(2)} t</dd>
              </div>
            </div>
          </div>

          {/* Stability Metrics + MetaCAD ShowMath Drawers */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 space-y-4">
            <h2 className="text-xl font-bold">Stability Metrics &amp; Transparent Math</h2>

            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold">GM (Metacentric Height)</span>
                  <span className="text-lg font-bold text-accent-light dark:text-accent-dark">{physics.GM.toFixed(3)} m</span>
                </div>
                <ShowMathAccordion label="GM" explanation={explanations.GM} />
              </div>

              <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold">KB (Keel to Buoyancy)</span>
                  <span className="text-lg font-bold">{physics.KB.toFixed(3)} m</span>
                </div>
                <ShowMathAccordion label="KB" explanation={explanations.KB} />
              </div>

              <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold">BM (Metacentric Radius)</span>
                  <span className="text-lg font-bold">{physics.BM.toFixed(3)} m</span>
                </div>
                <ShowMathAccordion label="BM" explanation={explanations.BM} />
              </div>

              <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold">KG (Center of Gravity)</span>
                  <span className="text-lg font-bold">{physics.KG.toFixed(3)} m</span>
                </div>
                <ShowMathAccordion label="KG" explanation={explanations.KG} />
                {explanations.freeSurfaceCorrection && (
                  <ShowMathAccordion label="Free-Surface Effect (FSE)" explanation={explanations.freeSurfaceCorrection} />
                )}
              </div>

              <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold">Roll Period</span>
                  <span className="text-lg font-bold">
                    {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                  </span>
                </div>
                <ShowMathAccordion label="Roll Period" explanation={explanations.rollPeriod} />
              </div>

              {physics.wolfson && (
                <div className="p-3 rounded-xl border border-border-light dark:border-border-dark">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold">Wolfson Freeboard (MGN 526)</span>
                    <span className="text-lg font-bold">
                      {physics.wolfson.freeboardCm.toFixed(1)} cm ({physics.wolfson.wolfsonZone.toUpperCase()})
                    </span>
                  </div>
                  <ShowMathAccordion label="Wolfson Freeboard" explanation={explanations.wolfsonFreeboard} />
                </div>
              )}
            </div>
          </div>

          {/* Hull Paint Mark Helper & Printable Stability Notice */}
          <HullPaintMarkCard boat={boat} physics={physics} />
          <StabilityNoticeCard boat={boat} physics={physics} />

          {/* Expandable Full MGN 526 Guide & Flowchart */}
          <div className="space-y-3">
            <button
              type="button"
              className="btn btn-outline btn-sm w-full"
              onClick={() => setShowMgnGuide(!showMgnGuide)}
            >
              {showMgnGuide ? 'Hide Complete MGN 526 (F) Guide & Flowchart' : 'Show Complete MGN 526 (F) Guide & Flowchart'}
            </button>
            {showMgnGuide && <Mgn526ReferenceDrawer boat={boat} />}
          </div>

          {/* GZ Curve */}
          {showGZCurve && renderGZCurve()}

          {/* Safety Thresholds */}
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <h2 className="text-xl font-bold mb-4">Safety Thresholds</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-200">Safe Zone:</span>
                <span className="font-bold text-emerald-300 tabular-nums">GM &gt; {boat.GM_safe}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-200">Caution Zone:</span>
                <span className="font-bold text-amber-300 tabular-nums">{boat.GM_caution}m &lt; GM &le; {boat.GM_safe}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-200">Danger Zone:</span>
                <span className="font-bold text-red-300 tabular-nums">GM &le; {boat.GM_caution}m</span>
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
