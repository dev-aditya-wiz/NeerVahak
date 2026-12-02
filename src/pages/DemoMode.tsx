import type { BoatSpec, LoadState } from '../engine/types';
import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import { calculatePhysics } from '../engine/physics';
import { t } from '../i18n/translations';

type DemoScenario = {
  id: string;
  name: string;
  boatId: string;
  load: LoadState;
  description: string;
  dangerLevel: 'safe' | 'caution' | 'danger';
};

const demoScenarios: DemoScenario[] = [
  { id: 'balanced', name: 'Balanced Load', boatId: 'kattumaram', load: { items: [{ id: 'c1', type: 'crew', name: '3 Crew', count: 3, weightPerUnit: 70, totalWeight: 210, position: { x: 0, y: 0, z: 0 } }], totalWeight: 210, totalCatchWeight: 0, totalCrewWeight: 210, totalFuelWeight: 0, totalGearWeight: 0, totalIceWeight: 0 }, description: 'Evenly distributed weight', dangerLevel: 'safe' },
  { id: 'overloaded', name: 'Overloaded Stern', boatId: 'kattumaram', load: { items: [{ id: 'c2', type: 'crew', name: '2 Crew', count: 2, weightPerUnit: 70, totalWeight: 140, position: { x: 0.5, y: 0, z: 0 } }, { id: 'c3', type: 'catch', name: '30 Crates', count: 30, weightPerUnit: 15, totalWeight: 450, position: { x: 0.5, y: 0, z: 1 }, speciesId: 'sardine' }], totalWeight: 590, totalCatchWeight: 450, totalCrewWeight: 140, totalFuelWeight: 0, totalGearWeight: 0, totalIceWeight: 0 }, description: 'Too much weight at stern', dangerLevel: 'danger' },
];

interface DemoModeProps {
  currentLanguage: string;
  onBack: () => void;
  onScenarioSelect: (boat: BoatSpec, load: LoadState) => void;
}

export function DemoMode({ currentLanguage, onBack, onScenarioSelect }: DemoModeProps): ReactNode {
  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button className="btn btn-outline btn-sm mb-6" onClick={onBack}>← {t('back', currentLanguage)}</button>
        <div className="space-y-3">
          <h1 className="text-2xl font-bold mb-4">{t('demo', currentLanguage)}</h1>
          {demoScenarios.map((scenario) => {
            const boat = (boats as unknown as BoatSpec[]).find((b) => b.id === scenario.boatId);
            if (!boat) return null;
            const physics = calculatePhysics(boat, scenario.load);
            const color = physics.verdict === 'safe' ? '#059669' : physics.verdict === 'caution' ? '#d97706' : '#dc2626';
            return (
              <button
                key={scenario.id}
                className="w-full text-left p-3 rounded border"
                style={{
                  backgroundColor: physics.verdict === 'safe' ? '#d1fae5' : physics.verdict === 'caution' ? '#fef3c7' : '#fee2e2',
                  borderColor: color,
                }}
                onClick={() => onScenarioSelect(boat, scenario.load)}
              >
                <div className="font-bold">{scenario.name}</div>
                <div className="text-sm opacity-70">GM: {physics.GM.toFixed(2)}m • {physics.verdict.toUpperCase()}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}