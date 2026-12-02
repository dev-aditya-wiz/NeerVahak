/**
 * NeerVahak - Complete UK MCA MGN 526 (F) Interactive Reference & Figure 1 Flowchart
 */

import { useState, type ReactNode } from 'react';
import { BookOpen, GitBranch, AlertOctagon, CheckSquare } from 'lucide-react';
import {
  MGN_526_SECTIONS,
  evaluateFigure1Flowchart,
  type Figure1FlowchartInput,
} from '../engine/mgn526';
import type { BoatSpec } from '../engine/types';

interface Mgn526ReferenceDrawerProps {
  boat?: BoatSpec;
}

export function Mgn526ReferenceDrawer({ boat }: Mgn526ReferenceDrawerProps): ReactNode {
  const [flowInput, setFlowInput] = useState<Figure1FlowchartInput>({
    loaUnder15m: (boat?.L ?? 10) < 15,
    newUnder12mPostOct2017: false,
    towing: false,
    warpPullOver10Tonnes: false,
    lifting: true,
    beamTrawler: false,
  });
  const [searchQuery, setSearchQuery] = useState('');

  const flowResult = evaluateFigure1Flowchart(flowInput);

  const filteredSections = MGN_526_SECTIONS.filter((sec) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.sectionRef.toLowerCase().includes(q) ||
      sec.keyPoints.some((p) => p.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* Interactive Figure 1 Decision Flowchart */}
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <div>
            <h3 className="text-base font-bold m-0">MGN 526 Annex 2 Figure 1 — Assessment Flowchart</h3>
            <p className="text-xs text-muted-light dark:text-muted-dark m-0">
              Select vessel parameters to determine required stability tools &amp; notices
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {(
            [
              ['loaUnder15m', 'LOA < 15 m (Existing / Under 12 m RL)'],
              ['newUnder12mPostOct2017', '12 m RL to <15 m LOA built after Oct 2017'],
              ['towing', 'Vessel engages in Towing'],
              ['warpPullOver10Tonnes', 'Warp Pull > 10 tonnes'],
              ['lifting', 'Vessel engages in Lifting / Hauling'],
              ['beamTrawler', 'Beam Trawler'],
            ] as [keyof Figure1FlowchartInput, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2 p-2.5 rounded-xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-navy-900 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={flowInput[key]}
                onChange={(e) => setFlowInput((prev) => ({ ...prev, [key]: e.target.checked }))}
                className="accent-sky-600 w-4 h-4"
              />
              <span className="font-medium">{label}</span>
            </label>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs space-y-1">
          <div className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4" />
            Required Assessment Path:
          </div>
          <div className="font-semibold text-fg-light dark:text-white">{flowResult.summary}</div>
        </div>
      </div>

      {/* Complete MGN 526 Guidance Knowledge Base */}
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h3 className="text-base font-bold m-0">Complete UK MCA MGN 526 (F) Safety Guide</h3>
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter rules (e.g. snag, tank, winch)..."
            className="px-3 py-1.5 text-xs rounded-xl border border-border-light dark:border-border-dark bg-bg-light dark:bg-navy-900 w-full sm:w-64"
          />
        </div>

        <div className="space-y-3">
          {filteredSections.map((sec) => (
            <div
              key={sec.id}
              className="p-3.5 rounded-xl border border-border-light dark:border-border-dark bg-bg-light/50 dark:bg-navy-900/60 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <h4 className="text-sm font-bold m-0">{sec.title}</h4>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900 text-sky-800 dark:text-sky-200">
                  {sec.sectionRef}
                </span>
              </div>

              <ul className="list-disc list-inside text-xs space-y-1 text-muted-light dark:text-muted-dark m-0">
                {sec.keyPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>

              {sec.criticalWarning && (
                <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-[11px] text-red-800 dark:text-red-200 flex items-start gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{sec.criticalWarning}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
