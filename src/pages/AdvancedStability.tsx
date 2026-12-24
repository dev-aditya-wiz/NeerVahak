/**
 * NeerVahak - Advanced Stability Analysis Page
 * Interactive What-If sliders, GZ curve, IMO criteria, and ShowMath accordions.
 */

import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, CheckCircle2, OctagonX } from 'lucide-react';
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
import { SurfaceCard, ActionButton, VerdictIcon, BoatLoadingSkeleton } from '../components';

const LazyBoat3DViewer = lazy(() =>
  import('../components/Boat3DViewer').then((m) => ({ default: m.Boat3DViewer }))
);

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
  const [showCriteria, setShowCriteria] = useState(true);
  const [previewHeelDeg, setPreviewHeelDeg] = useState(0);
  const [topLoadShiftPct, setTopLoadShiftPct] = useState(0);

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

  const gzAtPreviewHeel = useMemo(() => {
    const exact = GZCurve.find((p) => p.angle === previewHeelDeg);
    if (exact) return exact.GZ;
    const lower = [...GZCurve].reverse().find((p) => p.angle <= previewHeelDeg) ?? GZCurve[0];
    const upper = GZCurve.find((p) => p.angle >= previewHeelDeg) ?? GZCurve[GZCurve.length - 1];
    if (lower.angle === upper.angle) return lower.GZ;
    const t = (previewHeelDeg - lower.angle) / (upper.angle - lower.angle);
    return lower.GZ + t * (upper.GZ - lower.GZ);
  }, [GZCurve, previewHeelDeg]);

  const bannerTone =
    verdict.level === 'safe' ? 'safe' : verdict.level === 'caution' ? 'caution' : 'danger';

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Advanced Stability
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            What-if simulations, GZ curves, and IMO / MGN 526 criteria
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </ActionButton>
      </div>

      {/* Verdict Summary */}
      <SurfaceCard tone={bannerTone} padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VerdictIcon verdict={verdict.level} className="w-7 h-7 shrink-0" />
            <div>
              <h2 className="text-xl font-bold m-0 text-current">{verdict.message}</h2>
              <p className="text-xs sm:text-sm font-mono font-semibold tabular-nums m-0 opacity-90">
                GM {previewPhysics.GM.toFixed(3)} m • Max GZ {maxGZ.toFixed(3)} m @ {maxGZAngle}°
                {topLoadShiftPct > 0 && ` (+${topLoadShiftPct}% KG shift)`}
              </p>
            </div>
          </div>
          {(previewHeelDeg !== 0 || topLoadShiftPct !== 0) && (
            <ActionButton
              variant="outline"
              size="sm"
              className="bg-[#FFFFFF] dark:bg-[#132236]"
              onClick={() => {
                setPreviewHeelDeg(0);
                setTopLoadShiftPct(0);
              }}
            >
              Reset Sliders
            </ActionButton>
          )}
        </div>
      </SurfaceCard>

      {/* What-If Interactive 3D Preview */}
      <SurfaceCard
        title="Raise Load / Heel Test (What-If Preview)"
        subtitle="Adjust Heel Angle and Top-Load Shift (+KG%) to inspect GM and righting arm live"
        className="space-y-4"
      >
        <Suspense
          fallback={
            <BoatLoadingSkeleton
              dark
              currentLanguage={_currentLanguage}
              className="h-[340px]"
            />
          }
        >
          <LazyBoat3DViewer
            boat={boat}
            physics={previewPhysics}
            load={load}
            previewHeelDeg={previewHeelDeg}
            currentLanguage={_currentLanguage}
            className="h-[340px] rounded-xl"
          />
        </Suspense>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
            <div className="flex justify-between text-sm font-bold mb-2">
              <label htmlFor="heel-slider">Heel Angle Preview</label>
              <span className="font-mono text-[#0369A1] dark:text-[#7DD3FC] tabular-nums">
                {previewHeelDeg}° (GZ {gzAtPreviewHeel.toFixed(3)} m)
              </span>
            </div>
            <input
              id="heel-slider"
              type="range"
              min={0}
              max={60}
              step={1}
              value={previewHeelDeg}
              onChange={(e) => setPreviewHeelDeg(Number(e.target.value))}
              className="w-full accent-[#0369A1] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1] mt-1">
              <span>0° Upright</span>
              <span>30°</span>
              <span>60° Severe Heel</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
            <div className="flex justify-between text-sm font-bold mb-2">
              <label htmlFor="kg-shift-slider">Top-Load Shift (+KG%)</label>
              <span className="font-mono text-[#78350F] dark:text-[#FCD34D] tabular-nums">
                +{topLoadShiftPct}% (KG {previewPhysics.KG.toFixed(3)} m)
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
              className="w-full accent-[#B45309] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1] mt-1">
              <span>0% Baseline</span>
              <span>+25% Raised</span>
              <span>+50% Top-Heavy</span>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
        <MetricCard title="KB" value={previewPhysics.KB} unit="m" description="Buoyancy Height" />
        <MetricCard title="BM" value={previewPhysics.BM} unit="m" description="Metacentric Radius" />
        <MetricCard title="KG" value={previewPhysics.KG} unit="m" description="Gravity Height" />
        <MetricCard title="GM" value={previewPhysics.GM} unit="m" description="Metacentric Height" highlight />
        <MetricCard
          title="Roll P."
          value={Number.isFinite(previewPhysics.rollPeriod) ? previewPhysics.rollPeriod : 0}
          unit="s"
          description="Roll Period"
        />
        <MetricCard title="Max GZ" value={maxGZ} unit="m" description="Max Righting Arm" />
        <MetricCard title="Vanishing" value={vanishingAngle} unit="°" description="Vanishing Angle" />
        <MetricCard
          title="Dynamic"
          value={(areaUnderCurve * 180) / Math.PI}
          unit="m·°"
          description="Stability Area"
        />
      </div>

      {/* ShowMath */}
      <SurfaceCard title="Transparent Engineering Math" className="space-y-2">
        <ShowMathAccordion label="GM (Metacentric Height)" explanation={explanations.GM} defaultOpen />
        <ShowMathAccordion label="KG (Center of Gravity)" explanation={explanations.KG} />
        <ShowMathAccordion label="KB (Center of Buoyancy)" explanation={explanations.KB} />
        <ShowMathAccordion label="BM (Metacentric Radius)" explanation={explanations.BM} />
        <ShowMathAccordion label="Roll Period" explanation={explanations.rollPeriod} />
        <ShowMathAccordion label="Wolfson Freeboard (MGN 526)" explanation={explanations.wolfsonFreeboard} />
        {explanations.freeSurfaceCorrection && (
          <ShowMathAccordion label="Free-Surface Effect (FSE)" explanation={explanations.freeSurfaceCorrection} />
        )}
      </SurfaceCard>

      <HullPaintMarkCard boat={boat} physics={previewPhysics} />

      <div className="flex flex-wrap gap-2">
        <ActionButton variant="outline" size="sm" onClick={() => setShowGZCurve(!showGZCurve)}>
          {showGZCurve ? 'Hide GZ Curve' : 'Show GZ Curve'}
        </ActionButton>
        <ActionButton variant="outline" size="sm" onClick={() => setShowCriteria(!showCriteria)}>
          {showCriteria ? 'Hide IMO Criteria' : 'Show IMO Criteria'}
        </ActionButton>
      </div>

      {showGZCurve && (
        <GZCurveChart
          physics={previewPhysics}
          GZCurve={GZCurve}
          maxGZ={maxGZ}
          previewHeelDeg={previewHeelDeg}
          gzAtPreviewHeel={gzAtPreviewHeel}
        />
      )}

      {showCriteria && (
        <IMOCriteriaPanel
          physics={previewPhysics}
          boat={boat}
          imoCriteria={imoCriteria}
        />
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
  unit,
  description,
  highlight = false,
}: {
  title: string;
  value: number;
  unit: string;
  description: string;
  highlight?: boolean;
}): ReactNode {
  return (
    <SurfaceCard padding="sm" className="text-center">
      <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
        {description}
      </div>
      <div
        className={`text-xl font-mono font-bold mt-0.5 ${
          highlight
            ? 'text-[#0369A1] dark:text-[#7DD3FC]'
            : 'text-[#0F172A] dark:text-[#F8FAFC]'
        }`}
      >
        {value.toFixed(2)} {unit}
      </div>
      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{title}</div>
    </SurfaceCard>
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
  const width = 420;
  const height = 240;
  const scaleMax = Math.max(maxGZ, 0.1);
  const markerX = (previewHeelDeg / 90) * width;
  const markerY = height * 0.82 - (gzAtPreviewHeel / scaleMax) * (height * 0.68);

  return (
    <SurfaceCard
      title="GZ Curve (Righting Arm)"
      subtitle={`Dynamic stability: ${((areaUnderCurve(GZCurve) * 180) / Math.PI).toFixed(1)} m·°`}
      actions={
        previewHeelDeg > 0 && (
          <span className="text-xs font-mono font-bold text-[#0369A1] dark:text-[#7DD3FC]">
            @{previewHeelDeg}°: {gzAtPreviewHeel.toFixed(3)} m
          </span>
        )
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 min-w-[300px]">
          <g stroke="#CBD5E1" strokeDasharray="2,2">
            <line x1={0} y1={height * 0.82} x2={width} y2={height * 0.82} />
            <line x1={width * 0.33} y1={0} x2={width * 0.33} y2={height * 0.82} />
            <line x1={width * 0.66} y1={0} x2={width * 0.66} y2={height * 0.82} />
          </g>
          <path
            d={GZCurve.map((p, i) => {
              const x = (p.angle / 90) * width;
              const y = height * 0.82 - (p.GZ / scaleMax) * (height * 0.68);
              return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
            }).join(' ')}
            fill="none"
            stroke={
              physics.verdict === 'safe'
                ? '#15803D'
                : physics.verdict === 'caution'
                ? '#B45309'
                : '#B91C1C'
            }
            strokeWidth={2.5}
          />
          {previewHeelDeg > 0 && (
            <g>
              <line
                x1={markerX}
                y1={10}
                x2={markerX}
                y2={height * 0.82}
                stroke="#0369A1"
                strokeWidth={1.5}
                strokeDasharray="4,2"
              />
              <circle cx={markerX} cy={markerY} r={5.5} fill="#0369A1" stroke="#FFFFFF" strokeWidth={2} />
            </g>
          )}
          <text x={6} y={height * 0.94} fontSize={10} fill="#475569">0°</text>
          <text x={width / 2 - 8} y={height * 0.94} fontSize={10} fill="#475569">45°</text>
          <text x={width - 24} y={height * 0.94} fontSize={10} fill="#475569">90°</text>
          <text x={6} y={16} fontSize={10} fill="#475569">Max GZ: {maxGZ.toFixed(2)} m</text>
        </svg>
      </div>
    </SurfaceCard>
  );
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
    { name: 'Intact Stability (IS Code)', criteria: 'GM > 0.20 m', value: `GM = ${physics.GM.toFixed(3)} m`, passed: physics.GM > 0.2 },
    { name: 'Length-Based GM Criterion', criteria: `GM > ${Math.max(0.2, boat.L / 400).toFixed(3)} m`, value: `GM = ${physics.GM.toFixed(3)} m`, passed: physics.GM > Math.max(0.2, boat.L / 400) },
    { name: 'Righting Lever at 30°', criteria: 'GZ ≥ 0.20 m at 30°', value: `GZ(30°) = ${gz30.toFixed(3)} m`, passed: gz30 >= 0.2 },
    { name: 'Max Righting Arm Angle', criteria: 'Angle of Max GZ ≥ 25°', value: `Max GZ @ ${physics.maxGZAngle}°`, passed: physics.maxGZAngle >= 25 },
  ];

  return (
    <SurfaceCard title="IMO Stability Criteria (Decision-Support Reference)">
      <div className="space-y-2.5">
        {criteria.map((c, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]"
          >
            <div>
              <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">{c.name}</div>
              <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">{c.criteria}</div>
              <div className="text-xs font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {c.value}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-bold shrink-0 ${
                c.passed ? 'surface-safe' : 'surface-danger'
              }`}
            >
              {c.passed ? <CheckCircle2 className="w-4 h-4" /> : <OctagonX className="w-4 h-4" />}
              <span>{c.passed ? 'PASS' : 'FAIL'}</span>
            </span>
          </div>
        ))}
      </div>

      {!imoCriteria.passed && imoCriteria.issues.length > 0 && (
        <SurfaceCard tone="caution" padding="sm" className="mt-3">
          <div className="font-bold text-xs uppercase mb-1">Issues Found</div>
          <ul className="text-xs space-y-1 m-0 pl-4 list-disc">
            {imoCriteria.issues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </SurfaceCard>
      )}
    </SurfaceCard>
  );
}
