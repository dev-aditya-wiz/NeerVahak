/**
 * NeerVahak - Demo Mode
 * Practice scenarios with solid Daylight/Night maritime styling.
 */

import type { BoatSpec, LoadState } from '../engine/types';
import type { ReactNode } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { boats } from '../data/boats.json';
import { calculatePhysics } from '../engine/physics';
import { t } from '../i18n/translations';
import {
  SurfaceCard,
  ActionButton,
  VerdictIcon,
  getVerdictSymbol,
  ResilientBoatImage,
} from '../components';

type DemoScenario = {
  id: string;
  name: string;
  boatId: string;
  load: LoadState;
  description: string;
};

const demoScenarios: DemoScenario[] = [
  {
    id: 'balanced',
    name: 'Balanced Load',
    boatId: 'kattumaram',
    load: {
      items: [
        {
          id: 'c1',
          type: 'crew',
          name: '3 Crew',
          count: 3,
          weightPerUnit: 70,
          totalWeight: 210,
          position: { x: 0, y: 0, z: 0 },
        },
      ],
      totalWeight: 210,
      totalCatchWeight: 0,
      totalCrewWeight: 210,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    },
    description: 'Evenly distributed weight across centerline',
  },
  {
    id: 'overloaded',
    name: 'Overloaded Stern',
    boatId: 'kattumaram',
    load: {
      items: [
        {
          id: 'c2',
          type: 'crew',
          name: '2 Crew',
          count: 2,
          weightPerUnit: 70,
          totalWeight: 140,
          position: { x: 0.5, y: 0, z: 0 },
        },
        {
          id: 'c3',
          type: 'catch',
          name: '30 Crates',
          count: 30,
          weightPerUnit: 15,
          totalWeight: 450,
          position: { x: 0.5, y: 0, z: 1 },
          speciesId: 'sardine',
        },
      ],
      totalWeight: 590,
      totalCatchWeight: 450,
      totalCrewWeight: 140,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    },
    description: 'Excessive heavy catch stacked aft and high',
  },
];

interface DemoModeProps {
  currentLanguage: string;
  onBack: () => void;
  onScenarioSelect: (boat: BoatSpec, load: LoadState) => void;
}

export function DemoMode({
  currentLanguage,
  onBack,
  onScenarioSelect,
}: DemoModeProps): ReactNode {
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('demo', currentLanguage)} Scenarios
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Load an example trip to compare safe vs. overloaded stability
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      <div className="space-y-3">
        {demoScenarios.map((scenario) => {
          const boat = (boats as unknown as BoatSpec[]).find((b) => b.id === scenario.boatId);
          if (!boat) return null;
          const physics = calculatePhysics(boat, scenario.load);
          const badgeClass =
            physics.verdict === 'safe'
              ? 'surface-safe'
              : physics.verdict === 'caution'
              ? 'surface-caution'
              : 'surface-danger';

          return (
            <SurfaceCard
              key={scenario.id}
              interactive
              onClick={() => onScenarioSelect(boat, scenario.load)}
              className="flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <ResilientBoatImage
                src={boat.image || '/boats/kattumaram.webp?v=5'}
                alt={boat.name}
                currentLanguage={currentLanguage}
                compact
                className="w-full sm:w-28 h-20 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                    {scenario.name}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-xs font-extrabold uppercase ${badgeClass}`}
                  >
                    <VerdictIcon verdict={physics.verdict} className="w-3.5 h-3.5" />
                    <span aria-hidden="true">{getVerdictSymbol(physics.verdict)}</span>
                    <span>{physics.verdict}</span>
                  </span>
                </div>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
                  {scenario.description}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1 text-xs font-mono font-bold tabular-nums text-[#0369A1] dark:text-[#7DD3FC]">
                  <span>
                    {boat.name} • {scenario.load.totalWeight} kg • GM {physics.GM.toFixed(2)} m
                  </span>
                  <span className="inline-flex items-center gap-1 font-sans">
                    <Play className="w-3.5 h-3.5" /> Load
                  </span>
                </div>
              </div>
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
}
