/**
 * NeerVahak - Technical Details Page
 * Hydrostatics, ShowMath drawers, GZ curve, and Wolfson Hull Paint Mark.
 */

import { useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { getFormulaExplanations, resolveDeckType } from '../engine/stability';
import { ShowMathAccordion } from '../components/ShowMathAccordion';
import { HullPaintMarkCard } from '../components/HullPaintMarkCard';
import { StabilityNoticeCard } from '../components/StabilityNoticeCard';
import { Mgn526ReferenceDrawer } from '../components/Mgn526ReferenceDrawer';
import { SurfaceCard, ActionButton } from '../components';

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
    const width = 420;
    const height = 240;
    const maxGZ = Math.max(...physics.GZCurve.map((p) => p.GZ), 0.1);

    return (
      <SurfaceCard
        title="GZ Curve (Righting Arm)"
        subtitle={`Angle of Vanishing Stability: ${physics.vanishingStabilityAngle.toFixed(1)}°`}
      >
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 min-w-[300px]">
            <g stroke="#CBD5E1" strokeDasharray="2,2">
              <line x1={0} y1={height * 0.8} x2={width} y2={height * 0.8} />
              <line x1={width * 0.33} y1={0} x2={width * 0.33} y2={height * 0.8} />
              <line x1={width * 0.66} y1={0} x2={width * 0.66} y2={height * 0.8} />
            </g>
            <path
              d={physics.GZCurve.map((p, i) => {
                const x = (p.angle / 90) * width;
                const y = height * 0.8 - (p.GZ / maxGZ) * (height * 0.68);
                return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
              }).join(' ')}
              fill="none"
              stroke="#0369A1"
              strokeWidth={2.5}
            />
            {physics.GZCurve.map((p, i) => {
              if (i % 3 !== 0) return null;
              const x = (p.angle / 90) * width;
              const y = height * 0.8 - (p.GZ / maxGZ) * (height * 0.68);
              return <circle key={i} cx={x} cy={y} r={3.5} fill="#15803D" />;
            })}
            <line x1={0} y1={height * 0.8} x2={width} y2={height * 0.8} stroke="#475569" strokeWidth={1.2} />
            <line x1={0} y1={0} x2={0} y2={height * 0.8} stroke="#475569" strokeWidth={1.2} />
            <text x={6} y={height * 0.92} fontSize={11} fill="#475569">0°</text>
            <text x={width / 2 - 10} y={height * 0.92} fontSize={11} fill="#475569">45°</text>
            <text x={width - 26} y={height * 0.92} fontSize={11} fill="#475569">90°</text>
            <text x={8} y={18} fontSize={11} fill="#475569">Max GZ: {maxGZ.toFixed(2)} m</text>
          </svg>
        </div>
      </SurfaceCard>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Technical Details
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            {boat.name} • {deckType === 'open' ? 'Open Craft' : 'Decked Craft'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </ActionButton>
          {onOpenStudio && (
            <ActionButton variant="secondary" size="sm" onClick={onOpenStudio}>
              Hull Studio
            </ActionButton>
          )}
          {onAdvanced && (
            <ActionButton variant="primary" size="sm" onClick={onAdvanced}>
              Advanced
            </ActionButton>
          )}
        </div>
      </div>

      <SurfaceCard tone="info" padding="sm">
        <div className="text-xs sm:text-sm">
          <strong>Pre-Departure Decision-Support Aid:</strong> Estimates are based on parametric hull geometry, UK MCA MGN 526 (F), and IMO IS Code 2008. Not an IMO or classification-approved stability instrument.
        </div>
      </SurfaceCard>

      <SurfaceCard title={`Hydrostatic Properties (${deckType === 'open' ? 'Open Craft' : 'Decked Craft'})`}>
        <dl className="grid grid-cols-2 md:grid-cols-3 gap-4 m-0 tabular-nums">
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Length (L)</dt>
            <dd className="text-lg font-mono font-bold m-0">{boat.L} m</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Beam (B)</dt>
            <dd className="text-lg font-mono font-bold m-0">{boat.B} m</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Effective Draft (T)</dt>
            <dd className="text-lg font-mono font-bold m-0">{(physics.effectiveDraft ?? boat.T).toFixed(2)} m</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Block Coefficient (Cb)</dt>
            <dd className="text-lg font-mono font-bold m-0">{boat.Cb}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Waterplane Coef. (Cwp)</dt>
            <dd className="text-lg font-mono font-bold m-0">{boat.Cwp}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">Displacement</dt>
            <dd className="text-lg font-mono font-bold m-0">{physics.displacement.toFixed(2)} t</dd>
          </div>
        </dl>
      </SurfaceCard>

      <SurfaceCard title="Stability Metrics & Transparent Math" className="space-y-3">
        {[
          { label: 'GM (Metacentric Height)', value: `${physics.GM.toFixed(3)} m`, exp: explanations.GM, accent: true },
          { label: 'KB (Keel to Buoyancy)', value: `${physics.KB.toFixed(3)} m`, exp: explanations.KB },
          { label: 'BM (Metacentric Radius)', value: `${physics.BM.toFixed(3)} m`, exp: explanations.BM },
          { label: 'KG (Center of Gravity)', value: `${physics.KG.toFixed(3)} m`, exp: explanations.KG },
          {
            label: 'Roll Period',
            value: Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞',
            exp: explanations.rollPeriod,
          },
        ].map((row) => (
          <div
            key={row.label}
            className="p-3 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E]"
          >
            <div className="flex flex-wrap justify-between items-baseline gap-2">
              <span className="font-bold text-sm">{row.label}</span>
              <span
                className={`text-base font-mono font-bold tabular-nums ${
                  row.accent ? 'text-[#0369A1] dark:text-[#7DD3FC]' : ''
                }`}
              >
                {row.value}
              </span>
            </div>
            <ShowMathAccordion label={row.label} explanation={row.exp} />
          </div>
        ))}

        {explanations.freeSurfaceCorrection && (
          <div className="p-3 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E]">
            <ShowMathAccordion
              label="Free-Surface Effect (FSE)"
              explanation={explanations.freeSurfaceCorrection}
            />
          </div>
        )}

        {physics.wolfson && (
          <div className="p-3 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E]">
            <div className="flex flex-wrap justify-between items-baseline gap-2">
              <span className="font-bold text-sm">Wolfson Freeboard (MGN 526)</span>
              <span className="text-base font-mono font-bold tabular-nums">
                {physics.wolfson.freeboardCm.toFixed(1)} cm ({physics.wolfson.wolfsonZone.toUpperCase()})
              </span>
            </div>
            <ShowMathAccordion
              label="Wolfson Freeboard"
              explanation={explanations.wolfsonFreeboard}
            />
          </div>
        )}
      </SurfaceCard>

      <HullPaintMarkCard boat={boat} physics={physics} />
      <StabilityNoticeCard boat={boat} physics={physics} />

      <div className="space-y-3">
        <ActionButton
          variant="outline"
          fullWidth
          onClick={() => setShowMgnGuide(!showMgnGuide)}
        >
          {showMgnGuide
            ? 'Hide Complete MGN 526 (F) Guide & Flowchart'
            : 'Show Complete MGN 526 (F) Guide & Flowchart'}
        </ActionButton>
        {showMgnGuide && <Mgn526ReferenceDrawer boat={boat} />}
      </div>

      {showGZCurve && renderGZCurve()}

      <SurfaceCard title="Safety Thresholds">
        <div className="space-y-2 text-sm tabular-nums">
          <div className="flex justify-between gap-2">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Safe Zone:</span>
            <span className="font-mono font-bold text-[#14532D] dark:text-[#86EFAC]">
              GM &gt; {boat.GM_safe} m
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Caution Zone:</span>
            <span className="font-mono font-bold text-[#78350F] dark:text-[#FCD34D]">
              {boat.GM_caution} m &lt; GM &le; {boat.GM_safe} m
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Danger Zone:</span>
            <span className="font-mono font-bold text-[#7F1D1D] dark:text-[#FCA5A5]">
              GM &le; {boat.GM_caution} m
            </span>
          </div>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ActionButton variant="outline" onClick={() => setShowGZCurve(!showGZCurve)}>
          {showGZCurve ? 'Hide GZ Curve' : 'Show GZ Curve'}
        </ActionButton>
        <ActionButton variant="secondary" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Stability Check</span>
        </ActionButton>
      </div>
    </div>
  );
}
