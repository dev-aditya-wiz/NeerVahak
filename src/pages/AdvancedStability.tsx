/**
 * NeerVahak - Advanced Stability Analysis Page
 * MetaCAD-style ShowMath drawers, Interactive What-If Sliders, 3D Preview, and IMO/MGN 526 criteria
 */

import { useMemo, useState, type ReactNode } from 'react';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';
import {
  calculateGZCurve,
  findMaxGZ,
  findVanishingStabilityAngle,
  calculateAreaUnderGZCurve,
  calculateRollPeriod,
  checkIMOCriteria,
  getSafetyVerdict,
  getFormulaExplanations,
} from '../engine/stability';
import { ShowMathAccordion } from '../components/ShowMathAccordion';
import { HullPaintMarkCard } from '../components/HullPaintMarkCard';
import { Boat3DViewer } from '../components/Boat3DViewer';
import { LiquidWaterBackground } from '../components/LiquidWaterBackground';

interface AdvancedStabilityProps {
  physics: PhysicsResult;
  boat: BoatSpec;
  load: LoadState;
  onBack: () => void;
  currentLanguage: string;
}

export function AdvancedStability({
  physics,
  boat,
  load,
  onBack,
  currentLanguage: _currentLanguage,
}: AdvancedStabilityProps): ReactNode {
  const [showGZCurve, setShowGZCurve] = useState(true);
  const [showCriteria, setShowCriteria] = useState(false);
  const [previewHeelDeg, setPreviewHeelDeg] = useState(0);
  const [topLoadShiftPct, setTopLoadShiftPct] = useState(0);

  // Interactive What-If physics preview when Top-Load Shift (+KG%) changes
  const previewPhysics = useMemo<PhysicsResult>(() => {
    if (topLoadShiftPct === 0) return physics;

    const shiftedKG = physics.KG * (1 + topLoadShiftPct / 100);
    const shiftedGM = physics.KB + physics.BM - shiftedKG;
    const shiftedGZCurve = calculateGZCurve(shiftedGM, physics.BM);
    const { maxGZ, maxGZAngle } = findMaxGZ(shiftedGZCurve);
    const vanishingStabilityAngle = findVanishingStabilityAngle(shiftedGZCurve);
    const areaUnderGZCurve = calculateAreaUnderGZCurve(shiftedGZCurve);
    const rollPeriod = calculateRollPeriod(shiftedGM, boat.B);
    const verdict = getSafetyVerdict(shiftedGM, boat.GM_safe, boat.GM_caution);

    return {
      ...physics,
      KG: shiftedKG,
      GM: shiftedGM,
      GZCurve: shiftedGZCurve,
      maxGZ,
      maxGZAngle,
      vanishingStabilityAngle,
      areaUnderGZCurve,
      rollPeriod,
      verdict: verdict.level,
    };
  }, [physics, topLoadShiftPct, boat.B, boat.GM_safe, boat.GM_caution]);

  const GZCurve = previewPhysics.GZCurve;
  const { maxGZ, maxGZAngle } = findMaxGZ(GZCurve);
  const vanishingAngle = findVanishingStabilityAngle(GZCurve);
  const areaUnderCurve = calculateAreaUnderGZCurve(GZCurve);
  const imoCriteria = checkIMOCriteria(previewPhysics.GM, previewPhysics.displacement, boat.L);
  const verdict = getSafetyVerdict(previewPhysics.GM, boat.GM_safe, boat.GM_caution);
  const explanations = getFormulaExplanations(boat, load, previewPhysics);

  // Interpolate GZ at selected previewHeelDeg
  const gzAtPreviewHeel = useMemo(() => {
    const exact = GZCurve.find(p => p.angle === previewHeelDeg);
    if (exact) return exact.GZ;
    const lower = [...GZCurve].reverse().find(p => p.angle <= previewHeelDeg) ?? GZCurve[0];
    const upper = GZCurve.find(p => p.angle >= previewHeelDeg) ?? GZCurve[GZCurve.length - 1];
    if (lower.angle === upper.angle) return lower.GZ;
    const t = (previewHeelDeg - lower.angle) / (upper.angle - lower.angle);
    return lower.GZ + t * (upper.GZ - lower.GZ);
  }, [GZCurve, previewHeelDeg]);

  return (
    <div className="relative min-h-screen bg-[#041627] text-white overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant="calm" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Advanced Stability</h1>
        </div>

        {/* Honest Safety Scope */}
        <div className="mb-6 p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200">
          <strong>Pre-Departure Decision-Support Aid:</strong> Interactive hydrostatic preview per IMO IS Code 2008 &amp; UK MCA MGN 526 (F). Not an IMO/classification-approved instrument.
        </div>

        {/* Quick Verdict Banner */}
        <div
          className={`border rounded-2xl p-6 text-center mb-6 text-white backdrop-blur-xl ${
            verdict.level === 'safe'
              ? 'bg-emerald-500/18 border-emerald-400/45'
              : verdict.level === 'caution'
              ? 'bg-amber-500/18 border-amber-400/45'
              : 'bg-red-500/18 border-red-400/45'
          }`}
        >
          <div className="flex items-center justify-center gap-3 mb-2">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white text-2xl shadow-lg"
              style={{ backgroundColor: verdict.color }}
            >
              {verdict.level === 'safe' ? '✓' : verdict.level === 'caution' ? '⚠' : '✕'}
            </div>
            <h3 className="text-2xl font-extrabold text-white m-0">{verdict.message}</h3>
          </div>
          <p className="text-base sm:text-lg font-medium text-sky-100 m-0 tabular-nums">
            GM: {previewPhysics.GM.toFixed(3)}m • Max GZ: {maxGZ.toFixed(3)}m @ {maxGZAngle}°
            {topLoadShiftPct > 0 && ` (+${topLoadShiftPct}% KG simulation)`}
          </p>
        </div>

        {/* Raise Load / Heel Test Interactive Preview */}
        <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4 mb-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold m-0 border-0 pb-0">Raise Load / Heel Test (What-If Preview)</h2>
              <p className="text-xs text-muted-light dark:text-muted-dark mb-0">
                Adjust Heel Angle and Top-Load Shift (+KG%) to inspect GM and righting arm live
              </p>
            </div>
            {(previewHeelDeg !== 0 || topLoadShiftPct !== 0) && (
              <button
                type="button"
                onClick={() => {
                  setPreviewHeelDeg(0);
                  setTopLoadShiftPct(0);
                }}
                className="btn btn-outline text-xs px-3 py-1.5"
              >
                Reset
              </button>
            )}
          </div>

          <Boat3DViewer
            boat={boat}
            physics={previewPhysics}
            load={load}
            previewHeelDeg={previewHeelDeg}
            className="h-[340px]"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
              <div className="flex justify-between text-sm font-semibold mb-2">
                <label htmlFor="heel-slider">Heel Angle Preview</label>
                <span className="text-accent-light dark:text-accent-dark">{previewHeelDeg}° (GZ = {gzAtPreviewHeel.toFixed(3)} m)</span>
              </div>
              <input
                id="heel-slider"
                type="range"
                min={0}
                max={60}
                step={1}
                value={previewHeelDeg}
                onChange={(e) => setPreviewHeelDeg(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-muted-light mt-1">
                <span>0° Upright</span>
                <span>30°</span>
                <span>60° Severe Heel</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark">
              <div className="flex justify-between text-sm font-semibold mb-2">
                <label htmlFor="kg-shift-slider">Top-Load Shift (+KG%)</label>
                <span className="text-amber-600 dark:text-amber-400">
                  +{topLoadShiftPct}% (KG = {previewPhysics.KG.toFixed(3)} m)
                </span>
              </div>
              <input
                id="kg-shift-slider"
                type="range"
                min={0}
                max={50}
                step={1}
                value={topLoadShiftPct}
                onChange={(e) => setTopLoadShiftPct(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-muted-light mt-1">
                <span>0% Baseline</span>
                <span>+25% Raised</span>
                <span>+50% Top-Heavy</span>
              </div>
            </div>
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <MetricCard title="KB" value={previewPhysics.KB} unit="m" description="Keel to Center of Buoyancy" />
          <MetricCard title="BM" value={previewPhysics.BM} unit="m" description="Metacentric Radius" />
          <MetricCard title="KG" value={previewPhysics.KG} unit="m" description="Center of Gravity" />
          <MetricCard title="GM" value={previewPhysics.GM} unit="m" description="Metacentric Height" color={verdict.color} />
          <MetricCard title="Roll P." value={Number.isFinite(previewPhysics.rollPeriod) ? previewPhysics.rollPeriod : 0} unit="s" description="Roll Period" />
          <MetricCard title="Max Righting" value={maxGZ} unit="m" description="Maximum Righting Arm" />
          <MetricCard title="Vanishing" value={vanishingAngle} unit="°" description="Angle of Vanishing Stability" />
          <MetricCard title="Dynamic" value={(areaUnderCurve * 180) / Math.PI} unit="m-deg" description="Dynamic Stability Area" />
        </div>

        {/* MetaCAD-Style "Show Math" Accordions */}
        <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-6 space-y-2">
          <h2 className="text-lg font-bold m-0 border-0 pb-1">Transparent Engineering Math</h2>
          <ShowMathAccordion label="GM (Metacentric Height)" explanation={explanations.GM} defaultOpen />
          <ShowMathAccordion label="KG (Center of Gravity)" explanation={explanations.KG} />
          <ShowMathAccordion label="KB (Center of Buoyancy)" explanation={explanations.KB} />
          <ShowMathAccordion label="BM (Metacentric Radius)" explanation={explanations.BM} />
          <ShowMathAccordion label="Roll Period" explanation={explanations.rollPeriod} />
          <ShowMathAccordion label="Wolfson Freeboard (MGN 526)" explanation={explanations.wolfsonFreeboard} />
          {explanations.freeSurfaceCorrection && (
            <ShowMathAccordion label="Free-Surface Effect (FSE)" explanation={explanations.freeSurfaceCorrection} />
          )}
        </div>

        {/* Wolfson Hull Paint Mark Helper */}
        <div className="mb-6">
          <HullPaintMarkCard boat={boat} physics={previewPhysics} />
        </div>

        {/* GZ Curve Toggle */}
        <button
          className="btn btn-outline btn-sm mb-4"
          onClick={() => setShowGZCurve(!showGZCurve)}
        >
          {showGZCurve ? 'Hide GZ Curve' : 'Show GZ Curve'}
        </button>

        {/* GZ Curve Chart */}
        {showGZCurve && (
          <GZCurveChart
            physics={previewPhysics}
            GZCurve={GZCurve}
            maxGZ={maxGZ}
            previewHeelDeg={previewHeelDeg}
            gzAtPreviewHeel={gzAtPreviewHeel}
          />
        )}

        {/* IMO Criteria Toggle */}
        <button
          className="btn btn-outline btn-sm mb-4 mt-4"
          onClick={() => setShowCriteria(!showCriteria)}
        >
          {showCriteria ? 'Hide IMO Criteria' : 'Show IMO Criteria'}
        </button>

        {/* IMO Criteria */}
        {showCriteria && (
          <IMOCriteriaPanel
            physics={previewPhysics}
            boat={boat}
            imoCriteria={imoCriteria}
          />
        )}

        <div className="mt-6">
          <button className="btn btn-outline w-full" onClick={onBack}>
            ← Back to Stability Check
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  unit,
  description,
  color = '#0369a1',
}: {
  title: string;
  value: number;
  unit: string;
  description: string;
  color?: string;
}): ReactNode {
  return (
    <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 text-center">
      <div className="text-xs text-muted-light dark:text-muted-dark mb-1">{description}</div>
      <div className="text-2xl font-bold" style={{ color }}>{value.toFixed(2)} {unit}</div>
      <div className="text-lg font-semibold text-fg-light dark:text-fg-dark">{title}</div>
    </div>
  );
}

function GZCurveChart({
  physics,
  GZCurve,
  maxGZ,
  previewHeelDeg,
  gzAtPreviewHeel,
}: {
  physics: PhysicsResult;
  GZCurve: ReturnType<typeof calculateGZCurve>;
  maxGZ: number;
  previewHeelDeg: number;
  gzAtPreviewHeel: number;
}): ReactNode {
  const width = 400;
  const height = 240;
  const scaleMax = Math.max(maxGZ, 0.1);
  const markerX = (previewHeelDeg / 90) * width;
  const markerY = height * 0.82 - (gzAtPreviewHeel / scaleMax) * (height * 0.68);

  return (
    <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold m-0">GZ Curve (Righting Arm)</h3>
        {previewHeelDeg > 0 && (
          <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
            At {previewHeelDeg}°: GZ = {gzAtPreviewHeel.toFixed(3)} m
          </span>
        )}
      </div>
      <div className="text-xs text-muted-light dark:text-muted-dark mb-2">
        Dynamic stability: {areaUnderCurveToDegrees(areaUnderCurve(GZCurve)).toFixed(1)} m·°
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56">
        {/* Grid lines */}
        <g stroke="#e2e8f0" strokeDasharray="2,2">
          <line x1={0} y1={height * 0.82} x2={width} y2={height * 0.82} />
          <line x1={width * 0.33} y1={0} x2={width * 0.33} y2={height * 0.82} />
          <line x1={width * 0.66} y1={0} x2={width * 0.66} y2={height * 0.82} />
        </g>

        {/* GZ Curve */}
        <path
          d={GZCurve.map((p, i) => {
            const x = (p.angle / 90) * width;
            const y = height * 0.82 - (p.GZ / scaleMax) * (height * 0.68);
            return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
          }).join(' ')}
          fill="none"
          stroke={physics.verdict === 'safe' ? '#059669' : physics.verdict === 'caution' ? '#d97706' : '#dc2626'}
          strokeWidth={2.5}
        />

        {/* Data points */}
        {GZCurve.map((p, i) => {
          if (i % 3 !== 0) return null;
          const x = (p.angle / 90) * width;
          const y = height * 0.82 - (p.GZ / scaleMax) * (height * 0.68);
          return <circle key={i} cx={x} cy={y} r={3.5} fill="#059669" />;
        })}

        {/* Active Heel Slider Marker */}
        {previewHeelDeg > 0 && (
          <g>
            <line
              x1={markerX}
              y1={10}
              x2={markerX}
              y2={height * 0.82}
              stroke="#0284c7"
              strokeWidth={1.5}
              strokeDasharray="4,2"
            />
            <circle cx={markerX} cy={markerY} r={6} fill="#0284c7" stroke="#ffffff" strokeWidth={2} />
          </g>
        )}

        {/* X-axis labels */}
        <text x={5} y={height * 0.94} fontSize={10} fill="#475569">0°</text>
        <text x={width / 2 - 8} y={height * 0.94} fontSize={10} fill="#475569">45°</text>
        <text x={width - 22} y={height * 0.94} fontSize={10} fill="#475569">90°</text>

        {/* Max GZ label */}
        <text x={6} y={16} fontSize={10} fill="#475569">
          Max GZ: {maxGZ.toFixed(2)}m
        </text>
      </svg>
    </div>
  );
}

function areaUnderCurveToDegrees(area: number): number {
  return (area * 180) / Math.PI;
}

function areaUnderCurve(GZCurve: ReturnType<typeof calculateGZCurve>): number {
  let area = 0;
  for (let i = 1; i < GZCurve.length; i++) {
    const avgGZ = (GZCurve[i - 1].GZ + GZCurve[i].GZ) / 2;
    const deltaAngle = ((GZCurve[i].angle - GZCurve[i - 1].angle) * Math.PI) / 180;
    area += avgGZ * deltaAngle;
  }
  return area;
}

function IMOCriteriaPanel({
  physics,
  boat,
  imoCriteria,
}: {
  physics: PhysicsResult;
  boat: BoatSpec;
  imoCriteria: { passed: boolean; issues: string[] };
}): ReactNode {
  const gz30 = physics.GZCurve.find((p) => p.angle === 30)?.GZ ?? 0;

  const criteria = [
    {
      name: 'Intact Stability (IS Code)',
      criteria: 'GM > 0.20 m',
      value: `GM = ${physics.GM.toFixed(3)} m`,
      passed: physics.GM > 0.2,
    },
    {
      name: 'Length-Based GM Criterion',
      criteria: `GM > ${Math.max(0.2, boat.L / 400).toFixed(3)} m`,
      value: `GM = ${physics.GM.toFixed(3)} m`,
      passed: physics.GM > Math.max(0.2, boat.L / 400),
    },
    {
      name: 'Righting Lever at 30°',
      criteria: 'GZ ≥ 0.20 m at 30°',
      value: `GZ(30°) = ${gz30.toFixed(3)} m`,
      passed: gz30 >= 0.2,
    },
    {
      name: 'Max Righting Arm Angle',
      criteria: 'Angle of Max GZ ≥ 25°',
      value: `Max GZ @ ${physics.maxGZAngle}°`,
      passed: physics.maxGZAngle >= 25,
    },
  ];

  return (
    <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-4">
      <h3 className="font-semibold mb-3">IMO Stability Criteria (Decision-Support Reference)</h3>

      <div className="space-y-3">
        {criteria.map((c, i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-bg-light dark:bg-bg-dark rounded-lg">
            <div>
              <div className="font-medium">{c.name}</div>
              <div className="text-xs text-muted-light">{c.criteria}</div>
              <div className="text-xs">{c.value}</div>
            </div>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                c.passed
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
              }`}
            >
              {c.passed ? '✓' : '✕'}
            </div>
          </div>
        ))}
      </div>

      {!imoCriteria.passed && (
        <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
          <h4 className="font-medium text-amber-700 dark:text-amber-300 mb-1">Issues Found:</h4>
          <ul className="text-sm text-muted-light dark:text-muted-dark list-disc list-inside">
            {imoCriteria.issues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
