/**
 * NeerVahak - Demo Mode (Apple Liquid Glass UI with 3D Boat Images)
 */

import type { BoatSpec, LoadState } from '../engine/types';
import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import { calculatePhysics } from '../engine/physics';
import { t } from '../i18n/translations';
import { LiquidWaterLayout, PageContent, WaterCard, WaterButton } from '../components';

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
      items: [{ id: 'c1', type: 'crew', name: '3 Crew', count: 3, weightPerUnit: 70, totalWeight: 210, position: { x: 0, y: 0, z: 0 } }],
      totalWeight: 210,
      totalCatchWeight: 0,
      totalCrewWeight: 210,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    },
    description: 'Evenly distributed weight',
  },
  {
    id: 'overloaded',
    name: 'Overloaded Stern',
    boatId: 'kattumaram',
    load: {
      items: [
        { id: 'c2', type: 'crew', name: '2 Crew', count: 2, weightPerUnit: 70, totalWeight: 140, position: { x: 0.5, y: 0, z: 0 } },
        { id: 'c3', type: 'catch', name: '30 Crates', count: 30, weightPerUnit: 15, totalWeight: 450, position: { x: 0.5, y: 0, z: 1 }, speciesId: 'sardine' },
      ],
      totalWeight: 590,
      totalCatchWeight: 450,
      totalCrewWeight: 140,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    },
    description: 'Too much weight at stern',
  },
];

interface DemoModeProps {
  currentLanguage: string;
  onBack: () => void;
  onScenarioSelect: (boat: BoatSpec, load: LoadState) => void;
}

export function DemoMode({ currentLanguage, onBack, onScenarioSelect }: DemoModeProps): ReactNode {
  return (
    <LiquidWaterLayout backgroundVariant="ocean">
      <PageContent className="max-w-xl py-8">
        <div className="flex items-center justify-between gap-3">
          <WaterButton variant="secondary" size="sm" onClick={onBack} className="bg-white/10 text-white border-white/15">
            ← {t('back', currentLanguage)}
          </WaterButton>
          <h1 className="text-2xl font-bold text-white m-0">{t('demo', currentLanguage)}</h1>
        </div>

        <div className="space-y-4">
          {demoScenarios.map((scenario) => {
            const boat = (boats as unknown as BoatSpec[]).find((b) => b.id === scenario.boatId);
            if (!boat) return null;
            const physics = calculatePhysics(boat, scenario.load);
            return (
              <WaterCard
                key={scenario.id}
                interactive
                onClick={() => onScenarioSelect(boat, scenario.load)}
                className="bg-slate-900/60 border-white/15 flex items-center gap-4"
              >
                <img
                  src={boat.image || '/boats/kattumaram.png'}
                  alt={boat.name}
                  className="w-24 h-16 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-white text-base">{scenario.name}</div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                        physics.verdict === 'safe'
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : physics.verdict === 'caution'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                          : 'bg-red-500/20 text-red-200 border-red-400/40'
                      }`}
                    >
                      {physics.verdict}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">{scenario.description}</div>
                  <div className="text-xs font-mono text-sky-300 mt-1">GM: {physics.GM.toFixed(2)}m</div>
                </div>
              </WaterCard>
            );
          })}
        </div>
      </PageContent>
    </LiquidWaterLayout>
  );
}
