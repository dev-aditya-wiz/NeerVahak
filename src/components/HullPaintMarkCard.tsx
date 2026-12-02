import type { ReactNode } from 'react';
import { Ruler, AlertTriangle } from 'lucide-react';
import type { BoatSpec, PhysicsResult } from '../engine/types';
import { getFreeboardMarkDimensions, resolveDeckType } from '../engine/stability';
import { checkMgn503OperationalLimit } from '../engine/mgn526';

interface HullPaintMarkCardProps {
  boat: BoatSpec;
  physics: PhysicsResult;
}

export function HullPaintMarkCard({ boat, physics }: HullPaintMarkCardProps): ReactNode {
  const wolfson = physics.wolfson;
  if (!wolfson) return null;

  const deckType = resolveDeckType(boat);
  const dims = getFreeboardMarkDimensions(wolfson);
  const fRedCm = wolfson.FRedCm;
  const fAmberCm = wolfson.FAmberCm;
  const markDistM = wolfson.freeboardMarkPositionM;
  const mgn503 = checkMgn503OperationalLimit(wolfson.freeboardCm, deckType);

  const zoneColors = {
    green: 'bg-emerald-100 text-emerald-800 border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-950/50 dark:text-amber-300',
    red: 'bg-red-100 text-red-800 border-red-400 dark:bg-red-950/50 dark:text-red-300',
  };

  return (
    <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ruler className="w-5 h-5 text-accent-light dark:text-accent-dark shrink-0" />
          <div>
            <h3 className="text-lg font-bold m-0">Wolfson Hull Paint Mark Helper (MGN 526 §10)</h3>
            <p className="text-xs text-muted-light dark:text-muted-dark m-0">
              Paint contrasting colour at <strong>{markDistM.toFixed(2)} m</strong> forward from aft end (25% LOA) on both sides
            </p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${zoneColors[wolfson.wolfsonZone]}`}>
          {wolfson.wolfsonZone} zone
        </span>
      </div>

      {/* Authentic MGN 526 Mark Geometry: Hourglass (Decked) vs Inverted Triangle (Open) */}
      <div className="bg-slate-50 dark:bg-navy-950 rounded-xl p-3 border border-border-light dark:border-border-dark flex flex-col sm:flex-row items-center gap-4">
        <svg viewBox="0 0 260 135" className="w-60 h-32 shrink-0" aria-label="Wolfson hull freeboard paint mark diagram">
          {/* Hull profile */}
          <path d="M 18 28 L 210 28 L 238 56 L 200 105 L 22 105 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          {/* Deck / Gunwale reference line */}
          <line x1="14" y1="28" x2="215" y2="28" stroke="#0f172a" strokeWidth="3" />
          <text x="122" y="19" fontSize="9" fontWeight="bold" fill="#334155" textAnchor="middle">
            {deckType === 'decked' ? 'Top of Deck at Side' : 'Top of Gunwale'}
          </text>

          {/* 25% LOA line from stern (left = stern) */}
          <line x1="72" y1="8" x2="72" y2="118" stroke="#0284c7" strokeDasharray="3,2" strokeWidth="1.5" />
          <text x="72" y="129" fontSize="8.5" fill="#0284c7" textAnchor="middle">
            25% LOA ({markDistM.toFixed(2)}m from stern)
          </text>

          {/* Authentic MGN 526 Mark */}
          {deckType === 'decked' ? (
            <>
              {/* Hourglass mark below F_red */}
              <polygon points="62,54 82,54 72,70" fill="#0f172a" />
              <polygon points="72,70 62,86 82,86" fill="#0f172a" />
              <text x="90" y="45" fontSize="8" fill="#dc2626" fontWeight="bold">F_red ({fRedCm.toFixed(0)}cm)</text>
              <text x="90" y="74" fontSize="8" fill="#d97706" fontWeight="bold">F_amber ({(fAmberCm ?? fRedCm * 2).toFixed(0)}cm)</text>
            </>
          ) : (
            <>
              {/* Single downward triangle for Open Vessel */}
              <polygon points="62,64 82,64 72,92" fill="#0f172a" />
              <text x="90" y="52" fontSize="8" fill="#d97706" fontWeight="bold">F_red ({fRedCm.toFixed(0)}cm)</text>
              <text x="90" y="82" fontSize="8" fill="#475569">0.5·F_red ({dims.heightCm.toFixed(0)}cm)</text>
            </>
          )}

          {/* Waterline */}
          <line x1="8" y1="84" x2="248" y2="84" stroke="#0ea5e9" strokeWidth="2" />
          <text x="244" y="79" fontSize="8" fill="#0284c7" textAnchor="end">Waterline</text>
        </svg>

        <div className="grid grid-cols-2 gap-2.5 text-xs w-full">
          <div className="p-2 rounded-lg bg-white dark:bg-navy-900 border border-border-light dark:border-border-dark">
            <div className="text-muted-light dark:text-muted-dark">
              {deckType === 'decked' ? 'Hourglass Width (0.5×F_red)' : 'Triangle Width (0.25×F_red)'}
            </div>
            <div className="text-base font-bold">
              {deckType === 'decked' ? (0.5 * fRedCm).toFixed(1) : dims.widthCm.toFixed(1)} cm
            </div>
          </div>
          <div className="p-2 rounded-lg bg-white dark:bg-navy-900 border border-border-light dark:border-border-dark">
            <div className="text-muted-light dark:text-muted-dark">
              {deckType === 'decked' ? 'Hourglass Height (F_red)' : 'Triangle Height (0.5×F_red)'}
            </div>
            <div className="text-base font-bold">
              {deckType === 'decked' ? fRedCm.toFixed(1) : dims.heightCm.toFixed(1)} cm
            </div>
          </div>
          <div className="p-2 rounded-lg bg-white dark:bg-navy-900 border border-border-light dark:border-border-dark">
            <div className="text-muted-light dark:text-muted-dark">Remaining Freeboard</div>
            <div className="text-base font-bold">{wolfson.freeboardCm.toFixed(1)} cm</div>
          </div>
          <div className="p-2 rounded-lg bg-white dark:bg-navy-900 border border-border-light dark:border-border-dark">
            <div className="text-muted-light dark:text-muted-dark">Annex 1 Min Operational</div>
            <div className="text-base font-bold">{wolfson.minFreeboardCm.toFixed(1)} cm</div>
          </div>
        </div>
      </div>

      {/* MGN 503 20-Mile Fair-Weather Restriction Warning */}
      {mgn503.restrictedTo20Miles && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{mgn503.message}</div>
        </div>
      )}

      {/* Wave Height & Freeboard Thresholds */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
          <div className="text-muted-light dark:text-muted-dark">Hs Amber Limit</div>
          <div className="font-bold text-sm">{wolfson.HsAmber.toFixed(2)} m</div>
        </div>
        <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
          <div className="text-muted-light dark:text-muted-dark">Hs Red Limit</div>
          <div className="font-bold text-sm">{wolfson.HsRed.toFixed(2)} m</div>
        </div>
        {fAmberCm !== undefined ? (
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="text-muted-light dark:text-muted-dark">F_amber</div>
            <div className="font-bold text-sm">{fAmberCm.toFixed(1)} cm</div>
          </div>
        ) : (
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="text-muted-light dark:text-muted-dark">Hull Type</div>
            <div className="font-bold text-sm">Open (No Green)</div>
          </div>
        )}
        <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
          <div className="text-muted-light dark:text-muted-dark">F_red</div>
          <div className="font-bold text-sm">{fRedCm.toFixed(1)} cm</div>
        </div>
      </div>
    </div>
  );
}
